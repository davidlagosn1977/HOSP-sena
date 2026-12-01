package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.dto.ReporteDTO;
import com.hosp.sena.dto.ReporteDTO.ConteoCitas;
import com.hosp.sena.dto.ReporteDTO.ConteoEspecialidad;
import com.hosp.sena.dto.ReporteDTO.ConteoEstado;
import com.hosp.sena.dto.ReporteDTO.ConteoPersonas;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class ReporteDAO {
    public ReporteDTO consultar(LocalDate desde, LocalDate hasta, Integer idMedico) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            conexion.setReadOnly(true);
            ConteoPersonas pacientes = contarPacientes(conexion);
            List<ConteoEspecialidad> especialidades = new ArrayList<>();
            ConteoPersonas medicos = contarMedicos(conexion, especialidades);
            return new ReporteDTO(pacientes, medicos, especialidades, contarCitas(conexion, desde, hasta, idMedico));
        }
    }

    private ConteoPersonas contarPacientes(Connection conexion) throws SQLException {
        String sql = """
                SELECT COUNT(CASE WHEN estado = 'Activo' THEN 1 END) AS activos,
                       COUNT(CASE WHEN estado = 'Inactivo' THEN 1 END) AS inactivos
                FROM pacientes
                """;
        try (PreparedStatement consulta = conexion.prepareStatement(sql);
             ResultSet filas = consulta.executeQuery()) {
            filas.next();
            return new ConteoPersonas(filas.getLong("activos"), filas.getLong("inactivos"));
        }
    }

    private ConteoPersonas contarMedicos(Connection conexion, List<ConteoEspecialidad> especialidades)
            throws SQLException {
        String sql = """
                SELECT e.id_especialidad, e.nombre,
                       COUNT(CASE WHEN m.estado = 'Activo' THEN 1 END) AS activos,
                       COUNT(CASE WHEN m.estado = 'Inactivo' THEN 1 END) AS inactivos
                FROM medicos m JOIN especialidades e ON e.id_especialidad = m.id_especialidad
                GROUP BY e.id_especialidad, e.nombre
                ORDER BY e.nombre, e.id_especialidad
                """;
        long activos = 0;
        long inactivos = 0;
        try (PreparedStatement consulta = conexion.prepareStatement(sql);
             ResultSet filas = consulta.executeQuery()) {
            while (filas.next()) {
                long cantidad = filas.getLong("activos");
                activos += cantidad;
                inactivos += filas.getLong("inactivos");
                if (cantidad > 0) {
                    especialidades.add(new ConteoEspecialidad(
                            filas.getInt("id_especialidad"), filas.getString("nombre"), cantidad));
                }
            }
        }
        return new ConteoPersonas(activos, inactivos);
    }

    private ConteoCitas contarCitas(Connection conexion, LocalDate desde, LocalDate hasta, Integer idMedico)
            throws SQLException {
        String sql = "SELECT estado, COUNT(*) AS cantidad FROM citas WHERE 1 = 1"
                + (desde == null ? "" : " AND fecha_hora >= ? AND fecha_hora <= ?")
                + (idMedico == null ? "" : " AND id_medico = ?")
                + " GROUP BY estado";
        List<ConteoEstado> estados = new ArrayList<>();
        long total = 0;
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            int parametro = 1;
            if (desde != null) {
                consulta.setObject(parametro++, desde.atStartOfDay());
                consulta.setObject(parametro++, hasta.atTime(LocalTime.of(23, 59, 59, 999_999_000)));
            }
            if (idMedico != null) {
                consulta.setInt(parametro, idMedico);
            }
            try (ResultSet filas = consulta.executeQuery()) {
                while (filas.next()) {
                    long cantidad = filas.getLong("cantidad");
                    total += cantidad;
                    estados.add(new ConteoEstado(filas.getString("estado"), cantidad));
                }
            }
        }
        return new ConteoCitas(total, estados);
    }
}
