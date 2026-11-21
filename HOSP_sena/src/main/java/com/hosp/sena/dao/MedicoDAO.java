package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.Medico;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class MedicoDAO {
    private static final String COLUMNAS = "nombres, apellidos, tipo_documento, numero_documento, "
            + "telefono, email, estado, id_especialidad";
    private static final String CONSULTA = "SELECT id_medico, " + COLUMNAS + " FROM medicos";

    public Medico buscarPorId(int idMedico) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement consulta = conexion.prepareStatement(CONSULTA + " WHERE id_medico = ?")) {
            consulta.setInt(1, idMedico);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? leer(filas) : null;
            }
        }
    }

    public List<Medico> listar() throws SQLException {
        List<Medico> medicos = new ArrayList<>();
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement consulta = conexion.prepareStatement(CONSULTA + " ORDER BY id_medico");
             ResultSet filas = consulta.executeQuery()) {
            while (filas.next()) {
                medicos.add(leer(filas));
            }
        }
        return medicos;
    }

    public int guardar(Medico medico) throws SQLException {
        String sql = "INSERT INTO medicos (" + COLUMNAS + ") SELECT ?, ?, ?, ?, ?, ?, ?, id_especialidad "
                + "FROM especialidades WHERE id_especialidad = ? AND estado = 'Activo'";
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement sentencia = conexion.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            asignarCampos(sentencia, medico);
            if (sentencia.executeUpdate() == 0) {
                return 0;
            }
            try (ResultSet claves = sentencia.getGeneratedKeys()) {
                if (claves.next()) {
                    return claves.getInt(1);
                }
                throw new SQLException("No se obtuvo el ID del médico registrado");
            }
        }
    }

    public boolean actualizar(Medico medico) throws SQLException {
        String sql = "UPDATE medicos JOIN especialidades e ON e.estado = 'Activo' "
                + "SET nombres = ?, apellidos = ?, tipo_documento = ?, "
                + "numero_documento = ?, telefono = ?, email = ?, medicos.estado = ?, medicos.id_especialidad = e.id_especialidad "
                + "WHERE e.id_especialidad = ? AND id_medico = ?";
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement sentencia = conexion.prepareStatement(sql)) {
            asignarCampos(sentencia, medico);
            sentencia.setInt(9, medico.idMedico());
            return sentencia.executeUpdate() > 0;
        }
    }

    public boolean desactivar(int idMedico) throws SQLException {
        String sql = "UPDATE medicos SET estado = 'Inactivo' WHERE id_medico = ?";
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement sentencia = conexion.prepareStatement(sql)) {
            sentencia.setInt(1, idMedico);
            return sentencia.executeUpdate() > 0;
        }
    }

    private static Medico leer(ResultSet filas) throws SQLException {
        return new Medico(filas.getInt("id_medico"), filas.getString("nombres"),
                filas.getString("apellidos"), filas.getString("tipo_documento"),
                filas.getString("numero_documento"), filas.getString("telefono"),
                filas.getString("email"), filas.getString("estado"), filas.getInt("id_especialidad"));
    }

    private static void asignarCampos(PreparedStatement sentencia, Medico medico) throws SQLException {
        sentencia.setString(1, medico.nombres());
        sentencia.setString(2, medico.apellidos());
        sentencia.setString(3, medico.tipoDocumento());
        sentencia.setString(4, medico.numeroDocumento());
        sentencia.setString(5, medico.telefono());
        sentencia.setString(6, medico.email());
        sentencia.setString(7, medico.estado());
        sentencia.setInt(8, medico.idEspecialidad());
    }
}
