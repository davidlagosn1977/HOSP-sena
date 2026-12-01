package com.hosp.sena.service;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.dao.CitaDAO;
import com.hosp.sena.dao.HistoriaClinicaDAO;
import com.hosp.sena.dao.HistoriaClinicaVersionDAO;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.RecursoNoEncontradoException;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.model.Cita;
import com.hosp.sena.model.HistoriaClinica;
import com.hosp.sena.model.HistoriaClinicaVersion;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class HistoriaClinicaService {
    private final RelojAgenda reloj;
    private final HistoriaClinicaDAO historiaDAO;
    private final HistoriaClinicaVersionDAO versionDAO;
    private final CitaDAO citaDAO;

    public HistoriaClinicaService(HistoriaClinicaDAO historiaDAO,
            HistoriaClinicaVersionDAO versionDAO, CitaDAO citaDAO, RelojAgenda reloj) {
        this.reloj = reloj;
        this.historiaDAO = historiaDAO;
        this.versionDAO = versionDAO;
        this.citaDAO = citaDAO;
    }

    public HistoriaClinica registrar(int idCita, String antecedentes, String observaciones) throws SQLException {
        validarId(idCita);
        validarContenido(antecedentes, observaciones);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            try {
                conexion.setTransactionIsolation(Connection.TRANSACTION_READ_COMMITTED);
                conexion.setAutoCommit(false);
                Cita cita = citaDAO.buscarPorId(conexion, idCita, true);
                if (cita == null) throw new RecursoNoEncontradoException("Cita no encontrada");
                if (!"Programada".equals(cita.getEstado()) && !"Confirmada".equals(cita.getEstado())) {
                    throw new ConflictoException("Solo se puede registrar atención para una cita Programada o Confirmada");
                }
                validarPlazoRegistro(cita.getFechaHora(), reloj.ahora());
                LocalDateTime ahora = ahora();
                if (historiaDAO.existePorCita(conexion, idCita)) {
                    throw new ConflictoException("La cita ya tiene una historia clínica registrada");
                }
                HistoriaClinica historia = new HistoriaClinica(null, ahora, antecedentes, observaciones,
                        cita.getIdPaciente(), cita.getIdMedico(), idCita);
                int idHistoria = historiaDAO.insertar(conexion, historia);
                if (!citaDAO.marcarAtendida(conexion, idCita)) {
                    throw new ConflictoException("No se pudo finalizar la cita en su estado actual");
                }
                conexion.commit();
                return new HistoriaClinica(idHistoria, ahora, antecedentes, observaciones,
                        cita.getIdPaciente(), cita.getIdMedico(), idCita);
            } catch (SQLException | RuntimeException error) {
                deshacer(conexion, error);
                if (error instanceof SQLException sql) throw traducir(sql);
                throw error;
            }
        }
    }

    public HistoriaClinicaVersion registrarCorreccion(int idHistoria, int idMedicoResponsable,
            String motivoCorreccion, String antecedentes, String observaciones) throws SQLException {
        validarId(idHistoria);
        validarId(idMedicoResponsable);
        if (!tieneTexto(motivoCorreccion)) throw new ValidacionException("El motivo de corrección es obligatorio");
        validarLongitud(motivoCorreccion, "motivoCorreccion");
        validarContenido(antecedentes, observaciones);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            try {
                // Tras esperar el bloqueo, MAX debe ver las correcciones recién confirmadas.
                conexion.setTransactionIsolation(Connection.TRANSACTION_READ_COMMITTED);
                conexion.setAutoCommit(false);
                exigirHistoria(historiaDAO.buscarPorId(conexion, idHistoria, true));
                if (citaDAO.buscarMedico(conexion, idMedicoResponsable, false) == null) {
                    throw new RecursoNoEncontradoException("Médico responsable no encontrado");
                }
                Integer maximo = versionDAO.obtenerMaximoNumero(conexion, idHistoria);
                if (maximo != null && maximo == Integer.MAX_VALUE) {
                    throw new ConflictoException("Se alcanzó el límite de versiones de esta historia clínica");
                }
                int numeroVersion = maximo == null ? 2 : maximo + 1;
                LocalDateTime ahora = ahora();
                HistoriaClinicaVersion version = new HistoriaClinicaVersion(null, idHistoria, numeroVersion,
                        ahora, motivoCorreccion, idMedicoResponsable, antecedentes, observaciones);
                int idVersion = versionDAO.insertar(conexion, version);
                conexion.commit();
                return new HistoriaClinicaVersion(idVersion, idHistoria, numeroVersion,
                        ahora, motivoCorreccion, idMedicoResponsable, antecedentes, observaciones);
            } catch (SQLException | RuntimeException error) {
                deshacer(conexion, error);
                if (error instanceof SQLException sql) throw traducir(sql);
                throw error;
            }
        }
    }

    public List<ResumenHistoria> listar() throws SQLException {
        return listar(null);
    }

    public List<ResumenHistoria> listar(Integer idPaciente) throws SQLException {
        if (idPaciente != null) validarId(idPaciente);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            List<ResumenHistoria> resumenes = new ArrayList<>();
            for (HistoriaClinica historia : historiaDAO.listar(conexion, idPaciente)) {
                Integer maximo = versionDAO.obtenerMaximoNumero(conexion, historia.idHistoria());
                resumenes.add(new ResumenHistoria(historia.idHistoria(), historia.idCita(),
                        historia.idPaciente(), historia.idMedico(), historia.fechaCreacion(), maximo == null ? 1 : maximo));
            }
            return List.copyOf(resumenes);
        }
    }

    public DetalleHistoria buscarPorId(int idHistoria) throws SQLException {
        validarId(idHistoria);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            HistoriaClinica historia = exigirHistoria(historiaDAO.buscarPorId(conexion, idHistoria, false));
            HistoriaClinicaVersion ultima = versionDAO.buscarUltima(conexion, idHistoria);
            VersionClinica vigente = ultima == null ? versionOriginal(historia) : versionClinica(ultima);
            return new DetalleHistoria(historia.idHistoria(), historia.idCita(), historia.idPaciente(),
                    historia.idMedico(), historia.fechaCreacion(), vigente);
        }
    }

    public List<VersionClinica> listarVersiones(int idHistoria) throws SQLException {
        validarId(idHistoria);
        try (Connection conexion = DatabaseConnection.getConnection()) {
            HistoriaClinica historia = exigirHistoria(historiaDAO.buscarPorId(conexion, idHistoria, false));
            List<VersionClinica> versiones = new ArrayList<>();
            versiones.add(versionOriginal(historia));
            for (HistoriaClinicaVersion version : versionDAO.listarPorHistoria(conexion, idHistoria)) {
                versiones.add(versionClinica(version));
            }
            return List.copyOf(versiones);
        }
    }

    private static VersionClinica versionOriginal(HistoriaClinica historia) {
        return new VersionClinica(1, historia.fechaCreacion(), historia.idMedico(), null,
                historia.antecedentes(), historia.observaciones());
    }

    private static VersionClinica versionClinica(HistoriaClinicaVersion version) {
        return new VersionClinica(version.numeroVersion(), version.fechaModificacion(),
                version.idMedicoResponsable(), version.motivoCorreccion(), version.antecedentes(), version.observaciones());
    }

    private static HistoriaClinica exigirHistoria(HistoriaClinica historia) {
        if (historia == null) throw new RecursoNoEncontradoException("Historia clínica no encontrada");
        return historia;
    }

    private static void validarId(int id) {
        if (id <= 0) throw new ValidacionException("Los identificadores deben ser positivos");
    }

    private static boolean tieneTexto(String texto) {
        return texto != null && texto.codePoints().anyMatch(c -> !Character.isWhitespace(c) && !Character.isSpaceChar(c));
    }

    private static void validarContenido(String antecedentes, String observaciones) {
        if (!tieneTexto(antecedentes) && !tieneTexto(observaciones)) {
            throw new ValidacionException("Debe informar antecedentes u observaciones con contenido clínico");
        }
        validarLongitud(antecedentes, "antecedentes");
        validarLongitud(observaciones, "observaciones");
    }

    private static void validarLongitud(String texto, String campo) {
        if (texto != null && texto.getBytes(StandardCharsets.UTF_8).length > 65535) {
            throw new ValidacionException("El campo " + campo + " supera la capacidad máxima de texto");
        }
    }

    private static void validarPlazoRegistro(LocalDateTime inicio, LocalDateTime instanteRegistro) {
        if (instanteRegistro.isBefore(inicio)) {
            throw new ConflictoException("La cita aún no ha alcanzado su fecha y hora de inicio");
        }
        if (instanteRegistro.isAfter(inicio.plusHours(24))) {
            throw new ConflictoException("Han transcurrido más de 24 horas desde el inicio de la cita");
        }
    }

    private static LocalDateTime ahora() {
        // DATETIME sin fracciones representa la hora local de Colombia.
        return LocalDateTime.now(RelojAgenda.ZONA).withNano(0);
    }

    private static void deshacer(Connection conexion, Exception error) {
        try {
            conexion.rollback();
        } catch (SQLException rollback) {
            error.addSuppressed(rollback);
        }
    }

    private static SQLException traducir(SQLException error) {
        int codigo = error.getErrorCode();
        if (error instanceof SQLIntegrityConstraintViolationException || codigo == 1062
                || codigo == 1451 || codigo == 1452 || codigo == 3819 || codigo == 1213 || codigo == 1205
                || "40001".equals(error.getSQLState())) {
            ConflictoException conflicto = new ConflictoException(
                    "No se pudo guardar la información clínica por un conflicto de integridad o concurrencia");
            conflicto.initCause(error);
            throw conflicto;
        }
        return error;
    }

    // Resultados internos del Service: sin envoltorios HTTP ni anotaciones de serialización.
    public record ResumenHistoria(int idHistoria, int idCita, int idPaciente, int idMedico,
            LocalDateTime fechaCreacion, int numeroVersionVigente) {
    }

    public record VersionClinica(int numeroVersion, LocalDateTime fechaVersion, int idMedicoResponsable,
            String motivoCorreccion, String antecedentes, String observaciones) {
    }

    public record DetalleHistoria(int idHistoria, int idCita, int idPaciente, int idMedico,
            LocalDateTime fechaCreacion, VersionClinica versionVigente) {
    }
}
