package com.hosp.sena.service;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.dao.CitaDAO;
import com.hosp.sena.dto.AgendaDisponibleDTO;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.RecursoNoEncontradoException;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.model.Cita;
import com.hosp.sena.model.Medico;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.stereotype.Service;
import java.time.ZoneId;



@Service
public class CitaService {
    // DATETIME y el contrato JSON representan hora local de America/Bogota, sin offset.
    private static final LocalTime APERTURA = LocalTime.of(5, 0);
    private static final LocalTime CIERRE = LocalTime.of(22, 0);
    // Zona horaria oficial para las citas
    private static final ZoneId ZONA_COLOMBIA =
            ZoneId.of("America/Bogota");
    private static final Set<Integer> DURACIONES = Set.of(30, 60, 90, 120);
    private static final Set<String> FINALES = Set.of("Atendida", "Cancelada", "No asistió");
    private static final Set<String> ESTADOS = Set.of("Programada", "Confirmada", "Atendida", "Cancelada", "No asistió");
    private final CitaDAO citaDAO;

    public CitaService(CitaDAO citaDAO) {
        this.citaDAO = citaDAO;
    }

    public List<Cita> listar() throws SQLException {
        return citaDAO.listar();
    }

    public List<Cita> listar(Integer idMedico) throws SQLException {
        if (idMedico == null) return listar();
        validarId(idMedico);
        return citaDAO.listar(idMedico);
    }

    public Cita buscarPorId(int id) throws SQLException {
        validarId(id);
        return exigirCita(citaDAO.buscarPorId(id));
    }

    public int registrar(Cita cita, int idEspecialidad) throws SQLException {
        if (cita != null && cita.getEstado() == null) cita.setEstado("Programada");
        validar(cita, idEspecialidad);
        validarFechaFutura(cita.getFechaHora());
        if (!"Programada".equals(cita.getEstado())) {
            throw new ValidacionException("Una nueva cita debe estar Programada");
        }
        try (Connection conexion = DatabaseConnection.getConnection()) {
            // La consulta posterior a los bloqueos debe ver las reservas recién confirmadas.
            conexion.setTransactionIsolation(Connection.TRANSACTION_READ_COMMITTED);
            conexion.setAutoCommit(false);
            try {
                Medico medico = bloquearParticipantes(conexion, cita, null);
                validarRecursos(conexion, cita, medico, idEspecialidad, true);
                exigirDisponible(conexion, cita, 0);
                int id = citaDAO.insertar(conexion, cita);
                conexion.commit();
                return id;
            } catch (SQLException | RuntimeException error) {
                deshacer(conexion, error);
                if (error instanceof SQLException sql) throw traducir(sql);
                throw error;
            }
        }
    }

    public void actualizar(Cita cita, int idEspecialidad) throws SQLException {
        validar(cita, idEspecialidad);
        if (cita.getIdCita() == null) throw new ValidacionException("El ID de la cita es obligatorio");
        validarId(cita.getIdCita());
        if ("Atendida".equals(cita.getEstado())) {
            throw new ConflictoException("El estado Atendida solo puede establecerse mediante el registro clínico");
        }
        try (Connection conexion = DatabaseConnection.getConnection()) {
            conexion.setTransactionIsolation(Connection.TRANSACTION_READ_COMMITTED);
            conexion.setAutoCommit(false);
            try {
                Cita anterior = exigirCita(citaDAO.buscarPorId(conexion, cita.getIdCita(), true));
                validarTransicion(anterior, cita);
                Medico medico = bloquearParticipantes(conexion, cita, anterior);
                // Finalizar conserva la reserva y permite cerrar incluso si un participante fue desactivado.
                if (!FINALES.contains(cita.getEstado())) {
                    validarFechaFutura(cita.getFechaHora());
                    validarRecursos(conexion, cita, medico, idEspecialidad, true);
                    exigirDisponible(conexion, cita, cita.getIdCita());
                }
                if (!citaDAO.actualizar(conexion, cita)) {
                    throw new SQLException("No se pudo actualizar la cita");
                }
                conexion.commit();
            } catch (SQLException | RuntimeException error) {
                deshacer(conexion, error);
                if (error instanceof SQLException sql) throw traducir(sql);
                throw error;
            }
        }
    }

    private Medico bloquearParticipantes(Connection conexion, Cita cita, Cita anterior) throws SQLException {
        // Mismo orden para altas y cambios: pacientes por ID, después médicos por ID.
        TreeSet<Integer> pacientes = new TreeSet<>();
        TreeSet<Integer> medicos = new TreeSet<>();
        pacientes.add(cita.getIdPaciente());
        medicos.add(cita.getIdMedico());
        if (anterior != null) {
            pacientes.add(anterior.getIdPaciente());
            medicos.add(anterior.getIdMedico());
        }
        for (int id : pacientes) {
            String estado = citaDAO.estadoPaciente(conexion, id, true);
            if (estado == null) throw new RecursoNoEncontradoException("Paciente no encontrado");
        }
        Medico seleccionado = null;
        for (int id : medicos) {
            Medico medico = citaDAO.buscarMedico(conexion, id, true);
            if (medico == null) throw new RecursoNoEncontradoException("Médico no encontrado");
            if (id == cita.getIdMedico()) seleccionado = medico;
        }
        return seleccionado;
    }

    public List<Medico> medicosDisponibles(int idEspecialidad, int idPaciente, LocalDateTime inicio,
            int duracion, Integer idCitaExcluir) throws SQLException {
        validarId(idEspecialidad);
        validarId(idPaciente);
        validarHorario(inicio, duracion);
        int excluir = validarExclusion(idCitaExcluir);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            validarActivo(citaDAO.estadoPaciente(conexion, idPaciente, false), "Paciente");
            validarActivo(citaDAO.estadoEspecialidad(conexion, idEspecialidad, false), "Especialidad");
            List<Medico> disponibles = new ArrayList<>();
            for (Medico medico : citaDAO.medicosActivos(conexion, idEspecialidad)) {
                if (!citaDAO.existeSolapamiento(conexion, medico.idMedico(), idPaciente, inicio, duracion, excluir)) {
                    disponibles.add(medico);
                }
            }
            return disponibles;
        }
    }

    public List<LocalDateTime> horariosDisponibles(int idMedico, int idPaciente, LocalDate fecha,
            int duracion, Integer idCitaExcluir) throws SQLException {
        validarId(idMedico);
        validarId(idPaciente);
        if (fecha == null) throw new ValidacionException("La fecha es obligatoria");
        validarHorario(fecha.atTime(APERTURA), duracion);
        int excluir = validarExclusion(idCitaExcluir);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            Medico medico = citaDAO.buscarMedico(conexion, idMedico, false);
            if (medico == null) throw new RecursoNoEncontradoException("Médico no encontrado");
            validarActivo(medico.estado(), "Médico");
            validarActivo(citaDAO.estadoPaciente(conexion, idPaciente, false), "Paciente");
            validarActivo(citaDAO.estadoEspecialidad(conexion, medico.idEspecialidad(), false), "Especialidad");
            List<LocalDateTime> horarios = new ArrayList<>();
            LocalDateTime cierre = fecha.atTime(CIERRE);
            for (LocalDateTime inicio = fecha.atTime(APERTURA);
                    !inicio.plusMinutes(duracion).isAfter(cierre); inicio = inicio.plusMinutes(30)) {
                if (!citaDAO.existeSolapamiento(conexion, idMedico, idPaciente, inicio, duracion, excluir)) {
                    horarios.add(inicio);
                }
            }
            return horarios;
        }
    }

    public List<AgendaDisponibleDTO> agendaDisponible(int idPaciente, int idEspecialidad,
            LocalDate fecha, int duracion, Integer idCitaExcluir) throws SQLException {
        validarId(idPaciente);
        validarId(idEspecialidad);
        if (fecha == null) throw new ValidacionException("La fecha es obligatoria");
        LocalDateTime apertura = fecha.atTime(APERTURA);
        validarHorario(apertura, duracion);
        int excluir = validarExclusion(idCitaExcluir);

        try (Connection conexion = DatabaseConnection.getConnection()) {
            validarActivo(citaDAO.estadoPaciente(conexion, idPaciente, false), "Paciente");
            validarActivo(citaDAO.estadoEspecialidad(conexion, idEspecialidad, false), "Especialidad");
            LocalDateTime ahora = LocalDateTime.now(ZONA_COLOMBIA);
            LocalDateTime ultimoInicio = fecha.atTime(CIERRE).minusMinutes(duracion);
            if (!ultimoInicio.isAfter(ahora)) return List.of();

            List<Medico> medicos = citaDAO.medicosActivos(conexion, idEspecialidad);
            List<AgendaDisponibleDTO> agenda = new ArrayList<>();
            for (LocalDateTime inicio = apertura; !inicio.isAfter(ultimoInicio); inicio = inicio.plusMinutes(30)) {
                if (!inicio.isAfter(ahora)) continue;
                LocalDateTime fin = inicio.plusMinutes(duracion);
                for (Medico medico : medicos) {
                    if (!citaDAO.existeSolapamiento(conexion, medico.idMedico(), idPaciente, inicio, duracion, excluir)) {
                        agenda.add(new AgendaDisponibleDTO(medico.idMedico(), medico.nombres(),
                                medico.apellidos(), medico.idEspecialidad(), inicio, fin));
                    }
                }
            }
            return agenda;
        }
    }

    private int validarExclusion(Integer id) throws SQLException {
        if (id == null) return 0;
        Cita cita = buscarPorId(id);
        if (FINALES.contains(cita.getEstado())) throw new ConflictoException("Una cita finalizada no admite reprogramación");
        return id;
    }

    private void validarRecursos(Connection conexion, Cita cita, Medico medico,
            int idEspecialidad, boolean bloquear) throws SQLException {
        validarActivo(citaDAO.estadoPaciente(conexion, cita.getIdPaciente(), false), "Paciente");
        validarActivo(medico.estado(), "Médico");
        validarActivo(citaDAO.estadoEspecialidad(conexion, idEspecialidad, bloquear), "Especialidad");
        if (medico.idEspecialidad() != idEspecialidad) {
            throw new ValidacionException("El médico no pertenece a la especialidad seleccionada");
        }
    }

    private void exigirDisponible(Connection conexion, Cita cita, int excluir) throws SQLException {
        if (citaDAO.existeSolapamiento(conexion, cita.getIdMedico(), cita.getIdPaciente(),
                cita.getFechaHora(), cita.getDuracionMinutos(), excluir)) {
            throw new ConflictoException("El médico o el paciente ya tiene una cita en ese horario");
        }
    }

    public void validarHorario(LocalDateTime inicio, int duracion) {
        if (inicio == null) throw new ValidacionException("La fecha y hora son obligatorias");
        if (!DURACIONES.contains(duracion)) throw new ValidacionException("La duración debe ser 30, 60, 90 o 120 minutos");
        if (inicio.getYear() < 1000 || inicio.getYear() > 9999) throw new ValidacionException("La fecha está fuera de rango");
        if (inicio.getSecond() != 0 || inicio.getNano() != 0 || inicio.getMinute() % 30 != 0) {
            throw new ValidacionException("La cita debe iniciar en intervalos de 30 minutos, sin segundos");
        }
        if (inicio.toLocalTime().isBefore(APERTURA)
                || inicio.plusMinutes(duracion).isAfter(inicio.toLocalDate().atTime(CIERRE))) {
            throw new ValidacionException("La atención es de 05:00 a 22:00, hora de Colombia; la cita debe terminar dentro de ese horario");
        }
    }
    
    private void validarFechaFutura(LocalDateTime fechaHora) {
        if (!fechaHora.isAfter(LocalDateTime.now(ZONA_COLOMBIA))) {
            throw new ValidacionException(
                "La fecha y hora de la cita deben ser futuras"
            );
        }
    }
    

    private void validar(Cita cita, int idEspecialidad) {
        if (cita == null) throw new ValidacionException("La cita es obligatoria");
        validarId(cita.getIdPaciente());
        validarId(cita.getIdMedico());
        validarId(idEspecialidad);
        validarHorario(cita.getFechaHora(), cita.getDuracionMinutos());
        if (!"Presencial".equals(cita.getTipoCita()) && !"Virtual".equals(cita.getTipoCita())) {
            throw new ValidacionException("El tipo debe ser Presencial o Virtual");
        }
        if (cita.getEstado() == null || !ESTADOS.contains(cita.getEstado())) {
            throw new ValidacionException("Estado de cita no válido");
        }
        if (cita.getMotivo() != null && cita.getMotivo().codePointCount(0, cita.getMotivo().length()) > 255) {
            throw new ValidacionException("El motivo supera el máximo de 255 caracteres");
        }
        if (cita.getObservaciones() != null
                && cita.getObservaciones().getBytes(StandardCharsets.UTF_8).length > 65535) {
            throw new ValidacionException("Las observaciones superan la capacidad del campo");
        }
    }

    private void validarTransicion(Cita anterior, Cita nueva) {
        String estado = anterior.getEstado();
        if (FINALES.contains(estado)) throw new ConflictoException("Una cita finalizada no admite modificaciones");
        if (!"Programada".equals(estado) && !"Confirmada".equals(estado)) {
            throw new ConflictoException("El estado actual de la cita no permite modificaciones");
        }
        if ("Confirmada".equals(estado) && "Programada".equals(nueva.getEstado())) {
            throw new ConflictoException("Una cita Confirmada no puede volver a Programada");
        }
        if (FINALES.contains(nueva.getEstado()) && (anterior.getIdPaciente() != nueva.getIdPaciente()
                || anterior.getIdMedico() != nueva.getIdMedico()
                || !anterior.getFechaHora().equals(nueva.getFechaHora())
                || anterior.getDuracionMinutos() != nueva.getDuracionMinutos()
                || !anterior.getTipoCita().equals(nueva.getTipoCita()))) {
            throw new ConflictoException("Al finalizar una cita deben conservarse sus participantes, horario, duración y tipo");
        }
    }

    private static Cita exigirCita(Cita cita) {
        if (cita == null) throw new RecursoNoEncontradoException("Cita no encontrada");
        return cita;
    }

    private static void validarId(int id) {
        if (id <= 0) throw new ValidacionException("Los identificadores deben ser positivos");
    }

    private static void validarActivo(String estado, String recurso) {
        if (estado == null) throw new RecursoNoEncontradoException(recurso + " no encontrado");
        if (!"Activo".equals(estado)) throw new ValidacionException(recurso + " debe estar activo");
    }

    private static void deshacer(Connection conexion, Exception error) {
        try {
            conexion.rollback();
        } catch (SQLException rollback) {
            error.addSuppressed(rollback);
        }
    }

    private static SQLException traducir(SQLException error) {
        if (error.getErrorCode() == 1213 || error.getErrorCode() == 1205) {
            throw new ConflictoException("Otra operación está modificando la agenda. Consulta la disponibilidad e inténtalo de nuevo");
        }
        return error;
    }
}
