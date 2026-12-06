package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.Especialidad;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class EspecialidadDAO {
    public List<Especialidad> listar(boolean todas) throws SQLException {
        String sql = "SELECT id_especialidad, nombre, descripcion, estado FROM especialidades "
                + (todas ? "" : "WHERE estado = ? ") + "ORDER BY nombre";
        List<Especialidad> especialidades = new ArrayList<>();
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement sentencia = conexion.prepareStatement(sql)) {
            if (!todas) sentencia.setString(1, "Activo");
            try (ResultSet filas = sentencia.executeQuery()) {
                while (filas.next()) {
                    especialidades.add(new Especialidad(filas.getInt("id_especialidad"),
                            filas.getString("nombre"), filas.getString("descripcion"),
                            filas.getString("estado")));
                }
            }
        }
        return especialidades;
    }

    public int insertar(Especialidad e) throws SQLException {
        String sql = "INSERT INTO especialidades (nombre, descripcion, estado) VALUES (?, ?, ?)";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql, java.sql.Statement.RETURN_GENERATED_KEYS)) {
            asignarCampos(ps, e);
            ps.executeUpdate();
            try (ResultSet claves = ps.getGeneratedKeys()) {
                if (claves.next()) return claves.getInt(1);
                throw new SQLException("No se pudo recuperar el ID de la especialidad");
            }
        }
    }

    public boolean actualizar(Especialidad e) throws SQLException {
        String sql = "UPDATE especialidades SET nombre = ?, descripcion = ?, estado = ? WHERE id_especialidad = ?";
        try (Connection cn = DatabaseConnection.getConnection();
             PreparedStatement ps = cn.prepareStatement(sql)) {
            asignarCampos(ps, e);
            ps.setInt(4, e.idEspecialidad());
            return ps.executeUpdate() == 1;
        }
    }

    private void asignarCampos(PreparedStatement ps, Especialidad e) throws SQLException {
        ps.setString(1, e.nombre());
        ps.setString(2, e.descripcion());
        ps.setString(3, e.estado());
    }
}