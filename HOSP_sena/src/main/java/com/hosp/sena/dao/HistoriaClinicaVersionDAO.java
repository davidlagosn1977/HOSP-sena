package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.HistoriaClinicaVersion;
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
public class HistoriaClinicaVersionDAO {
    private static final String COLUMNAS = "id_historia, numero_version, fecha_modificacion, "
            + "motivo_correccion, id_medico_responsable, antecedentes, observaciones";
    private static final String CONSULTA = "SELECT id_version, " + COLUMNAS + " FROM historia_clinica_versiones";

    // El Service bloquea el original y calcula el número antes de insertar en esta conexión.
    public int insertar(Connection conexion, HistoriaClinicaVersion version) throws SQLException {
        String sql = "INSERT INTO historia_clinica_versiones (" + COLUMNAS + ") VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement consulta = conexion.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            consulta.setInt(1, version.idHistoria());
            consulta.setInt(2, version.numeroVersion());
            consulta.setObject(3, version.fechaModificacion());
            consulta.setString(4, version.motivoCorreccion());
            consulta.setInt(5, version.idMedicoResponsable());
            consulta.setString(6, version.antecedentes());
            consulta.setString(7, version.observaciones());
            if (consulta.executeUpdate() != 1) {
                throw new SQLException("No se pudo insertar la versión de historia clínica");
            }
            try (ResultSet claves = consulta.getGeneratedKeys()) {
                if (claves.next()) return claves.getInt(1);
            }
            throw new SQLException("No se obtuvo el ID de la versión de historia clínica");
        }
    }

    public List<HistoriaClinicaVersion> listarPorHistoria(int idHistoria) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return listarPorHistoria(conexion, idHistoria);
        }
    }

    public List<HistoriaClinicaVersion> listarPorHistoria(Connection conexion, int idHistoria) throws SQLException {
        List<HistoriaClinicaVersion> versiones = new ArrayList<>();
        String sql = CONSULTA + " WHERE id_historia = ? ORDER BY numero_version ASC";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idHistoria);
            try (ResultSet filas = consulta.executeQuery()) {
                while (filas.next()) versiones.add(leer(filas));
            }
        }
        return versiones;
    }

    public HistoriaClinicaVersion buscarUltima(int idHistoria) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return buscarUltima(conexion, idHistoria);
        }
    }

    public HistoriaClinicaVersion buscarUltima(Connection conexion, int idHistoria) throws SQLException {
        String sql = CONSULTA + " WHERE id_historia = ? ORDER BY numero_version DESC LIMIT 1";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idHistoria);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? leer(filas) : null;
            }
        }
    }

    // Devuelve null si no hay correcciones; la versión original no está en esta tabla.
    // El Service decide el siguiente número bajo el bloqueo del registro original.
    public Integer obtenerMaximoNumero(Connection conexion, int idHistoria) throws SQLException {
        String sql = "SELECT MAX(numero_version) AS numero_version FROM historia_clinica_versiones WHERE id_historia = ?";
        try (PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setInt(1, idHistoria);
            try (ResultSet filas = consulta.executeQuery()) {
                return filas.next() ? filas.getObject("numero_version", Integer.class) : null;
            }
        }
    }

    private static HistoriaClinicaVersion leer(ResultSet filas) throws SQLException {
        return new HistoriaClinicaVersion(filas.getInt("id_version"), filas.getInt("id_historia"),
                filas.getInt("numero_version"), filas.getObject("fecha_modificacion", LocalDateTime.class),
                filas.getString("motivo_correccion"), filas.getInt("id_medico_responsable"),
                filas.getString("antecedentes"), filas.getString("observaciones"));
    }
}
