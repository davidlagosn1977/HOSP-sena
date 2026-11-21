
package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.Cita;
import com.hosp.sena.model.Medico;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;
import java.sql.Statement;
import java.time.LocalDateTime;

@Repository
public class CitaDAO {

    private static final String CONSULTA =
        "SELECT * FROM citas";

    public List<Cita> listar() throws SQLException {
        return listar(null);
    }

    public List<Cita> listar(Integer idMedico) throws SQLException {

        List<Cita> citas = new ArrayList<>();
        String sql = CONSULTA + (idMedico == null ? "" : " WHERE id_medico = ?");

        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement consulta = conexion.prepareStatement(sql)) {

            if (idMedico != null) consulta.setInt(1, idMedico);
            try (ResultSet filas = consulta.executeQuery()) {
                while (filas.next()) {
                    citas.add(leer(filas));
                }
            }
        }

        return citas;
    }
    
    
    private Cita leer(ResultSet filas) throws SQLException {

        Cita cita = new Cita();

        cita.setIdCita(filas.getInt("id_cita"));
        cita.setFechaHora(filas.getObject("fecha_hora", LocalDateTime.class));
        cita.setDuracionMinutos(filas.getInt("duracion_minutos"));
        cita.setMotivo(filas.getString("motivo"));
        cita.setTipoCita(filas.getString("tipo_cita"));
        cita.setEstado(filas.getString("estado"));
        cita.setObservaciones(filas.getString("observaciones"));
        cita.setIdPaciente(filas.getInt("id_paciente"));
        cita.setIdMedico(filas.getInt("id_medico"));

        return cita;
    }

    
    public Cita buscarPorId(int idCita) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return buscarPorId(conexion, idCita, false);
        }
    }

    public Cita buscarPorId(Connection conexion, int idCita, boolean bloquear) throws SQLException {

        try (PreparedStatement consulta = conexion.prepareStatement(
                 CONSULTA + " WHERE id_cita = ?" + (bloquear ? " FOR UPDATE" : ""))) {

            consulta.setInt(1, idCita);

            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? leer(filas) : null;
            }
        }
    }
    

    public int insertar(Cita cita) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return insertar(conexion, cita);
        }
    }

    public int insertar(Connection conexion, Cita cita) throws SQLException {

        String sql = "INSERT INTO citas "
                + "(fecha_hora, duracion_minutos, motivo, tipo_cita, "
                + "estado, observaciones, id_paciente, id_medico) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

        try (PreparedStatement consulta = conexion.prepareStatement(
                     sql, Statement.RETURN_GENERATED_KEYS)) {

            consulta.setObject(1, cita.getFechaHora());
            consulta.setInt(2, cita.getDuracionMinutos());
            consulta.setString(3, cita.getMotivo());
            consulta.setString(4, cita.getTipoCita());
            consulta.setString(5, cita.getEstado());
            consulta.setString(6, cita.getObservaciones());
            consulta.setInt(7, cita.getIdPaciente());
            consulta.setInt(8, cita.getIdMedico());

            int filasAfectadas = consulta.executeUpdate();

            if (filasAfectadas != 1) {
                throw new SQLException("No se pudo insertar la cita");
            }

            try (ResultSet claves = consulta.getGeneratedKeys()) {
                if (claves.next()) {
                    int id = claves.getInt(1);
                    cita.setIdCita(id);
                    return id;
                }
            }

            throw new SQLException("No se obtuvo el ID de la cita");
        }
    }


    // El servicio llamador administra la transacción junto con el registro clínico.
    public boolean marcarAtendida(Connection conexion, int idCita) throws SQLException {
        String sql = "UPDATE citas SET estado = 'Atendida' "
                + "WHERE id_cita = ? AND estado IN ('Programada', 'Confirmada')";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idCita);
            return consulta.executeUpdate() == 1;
        }
    }

    public boolean actualizar(Cita cita) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return actualizar(conexion, cita);
        }
    }

    public boolean actualizar(Connection conexion, Cita cita) throws SQLException {

        String sql = "UPDATE citas SET "
                + "fecha_hora = ?, duracion_minutos = ?, "
                + "motivo = ?, tipo_cita = ?, estado = ?, "
                + "observaciones = ?, id_paciente = ?, id_medico = ? "
                + "WHERE id_cita = ?";

        if (cita.getIdCita() == null) {
            throw new IllegalArgumentException("La cita debe tener un ID");
        }

        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {

            consulta.setObject(1, cita.getFechaHora());
            consulta.setInt(2, cita.getDuracionMinutos());
            consulta.setString(3, cita.getMotivo());
            consulta.setString(4, cita.getTipoCita());
            consulta.setString(5, cita.getEstado());
            consulta.setString(6, cita.getObservaciones());
            consulta.setInt(7, cita.getIdPaciente());
            consulta.setInt(8, cita.getIdMedico());
            consulta.setInt(9, cita.getIdCita());

            return consulta.executeUpdate() == 1;
        }
    }

    
    public boolean existeSolapamiento(
            int idMedico,
            int idPaciente,
            LocalDateTime inicio,
            int duracionMinutos,
            int idCitaExcluir) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return existeSolapamiento(conexion, idMedico, idPaciente, inicio,
                    duracionMinutos, idCitaExcluir);
        }
    }

    public boolean existeSolapamiento(Connection conexion, int idMedico, int idPaciente,
            LocalDateTime inicio, int duracionMinutos, int idCitaExcluir) throws SQLException {

        LocalDateTime fin = inicio.plusMinutes(duracionMinutos);

        String sql = "SELECT 1 FROM citas "
                + "WHERE estado <> 'Cancelada' "
                + "AND (id_medico = ? OR id_paciente = ?) "
                + "AND id_cita <> ? "
                + "AND fecha_hora < ? "
                + "AND DATE_ADD(fecha_hora, INTERVAL duracion_minutos MINUTE) > ? "
                + "LIMIT 1";

        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {

            consulta.setInt(1, idMedico);
            consulta.setInt(2, idPaciente);
            consulta.setInt(3, idCitaExcluir);
            consulta.setObject(4, fin);
            consulta.setObject(5, inicio);

            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next();
            }
        }
    }


    public String estadoPaciente(Connection conexion, int idPaciente, boolean bloquear) throws SQLException {
        return consultarEstado(conexion, "SELECT estado FROM pacientes WHERE id_paciente = ?"
                + (bloquear ? " FOR UPDATE" : ""), idPaciente);
    }

    public String estadoEspecialidad(Connection conexion, int idEspecialidad, boolean bloquear) throws SQLException {
        return consultarEstado(conexion, "SELECT estado FROM especialidades WHERE id_especialidad = ?"
                + (bloquear ? " FOR SHARE" : ""), idEspecialidad);
    }

    private String consultarEstado(Connection conexion, String sql, int id) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, id);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? filas.getString("estado") : null;
            }
        }
    }

    public Medico buscarMedico(Connection conexion, int idMedico, boolean bloquear) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement(
                "SELECT * FROM medicos WHERE id_medico = ?" + (bloquear ? " FOR UPDATE" : ""))) {
            consulta.setInt(1, idMedico);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? leerMedico(filas) : null;
            }
        }
    }

    public List<Medico> medicosActivos(Connection conexion, int idEspecialidad) throws SQLException {
        List<Medico> medicos = new ArrayList<>();
        try (PreparedStatement consulta = conexion.prepareStatement(
                "SELECT * FROM medicos WHERE id_especialidad = ? AND estado = 'Activo' ORDER BY id_medico")) {
            consulta.setInt(1, idEspecialidad);
            try (ResultSet filas = consulta.executeQuery()) {
                while (filas.next()) medicos.add(leerMedico(filas));
            }
        }
        return medicos;
    }

    private Medico leerMedico(ResultSet filas) throws SQLException {
        return new Medico(filas.getInt("id_medico"), filas.getString("nombres"),
                filas.getString("apellidos"), filas.getString("tipo_documento"),
                filas.getString("numero_documento"), filas.getString("telefono"),
                filas.getString("email"), filas.getString("estado"), filas.getInt("id_especialidad"));
    }
}

