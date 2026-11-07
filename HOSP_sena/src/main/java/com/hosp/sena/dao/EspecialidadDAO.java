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
    public List<Especialidad> listarActivas() throws SQLException {
        String sql = "SELECT id_especialidad, nombre, descripcion, estado FROM especialidades "
                + "WHERE estado = ? ORDER BY nombre";
        List<Especialidad> especialidades = new ArrayList<>();
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement sentencia = conexion.prepareStatement(sql)) {
            sentencia.setString(1, "Activo");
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
}