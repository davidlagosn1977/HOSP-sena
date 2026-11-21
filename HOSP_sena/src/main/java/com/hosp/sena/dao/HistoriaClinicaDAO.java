package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.HistoriaClinica;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class HistoriaClinicaDAO {
    private static final String COLUMNAS = "fecha_creacion, antecedentes, observaciones, "
            + "id_paciente, id_medico, id_cita";
    private static final String CONSULTA = "SELECT id_historia, " + COLUMNAS + " FROM historia_clinica";

    // El Service administra la conexión y la transacción compartida con Citas.
    public int insertar(Connection conexion, HistoriaClinica historia) throws SQLException {
        String sql = "INSERT INTO historia_clinica (" + COLUMNAS + ") VALUES (?, ?, ?, ?, ?, ?)";
        try (PreparedStatement consulta = conexion.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            consulta.setObject(1, historia.fechaCreacion());
            consulta.setString(2, historia.antecedentes());
            consulta.setString(3, historia.observaciones());
            consulta.setInt(4, historia.idPaciente());
            consulta.setInt(5, historia.idMedico());
            consulta.setInt(6, historia.idCita());
            if (consulta.executeUpdate() != 1) {
                throw new SQLException("No se pudo insertar la historia clínica");
            }
            try (ResultSet claves = consulta.getGeneratedKeys()) {
                if (claves.next()) return claves.getInt(1);
            }
            throw new SQLException("No se obtuvo el ID de la historia clínica");
        }
    }

    public HistoriaClinica buscarPorId(int idHistoria) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return buscarPorId(conexion, idHistoria, false);
        }
    }

    // Para bloquear, el Service debe haber iniciado la transacción en esta conexión.
    public HistoriaClinica buscarPorId(Connection conexion, int idHistoria, boolean bloquear) throws SQLException {
        String sql = CONSULTA + " WHERE id_historia = ?" + (bloquear ? " FOR UPDATE" : "");
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idHistoria);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? leer(filas) : null;
            }
        }
    }

    public List<HistoriaClinica> listar() throws SQLException {
        return listar(null);
    }

    public List<HistoriaClinica> listar(Integer idPaciente) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return listar(conexion, idPaciente);
        }
    }

    public List<HistoriaClinica> listar(Connection conexion, Integer idPaciente) throws SQLException {
        String sql = CONSULTA + (idPaciente == null ? "" : " WHERE id_paciente = ?")
                + " ORDER BY fecha_creacion DESC, id_historia DESC";
        List<HistoriaClinica> historias = new ArrayList<>();
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            if (idPaciente != null) consulta.setInt(1, idPaciente);
            try (ResultSet filas = consulta.executeQuery()) {
                while (filas.next()) historias.add(leer(filas));
            }
        }
        return historias;
    }

    public boolean existePorCita(int idCita) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return existePorCita(conexion, idCita);
        }
    }

    public boolean existePorCita(Connection conexion, int idCita) throws SQLException {
        String sql = "SELECT 1 FROM historia_clinica WHERE id_cita = ? LIMIT 1";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idCita);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next();
            }
        }
    }

    private static HistoriaClinica leer(ResultSet filas) throws SQLException {
        return new HistoriaClinica(filas.getInt("id_historia"),
                filas.getObject("fecha_creacion", LocalDateTime.class), filas.getString("antecedentes"),
                filas.getString("observaciones"), filas.getInt("id_paciente"),
                filas.getInt("id_medico"), filas.getInt("id_cita"));
    }
}
