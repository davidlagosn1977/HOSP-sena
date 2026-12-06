package com.hosp.sena.dao;

import com.hosp.sena.config.DatabaseConnection;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioDAO {
    public Optional<Cuenta> buscar(String usuario) throws SQLException {
        String sql = "SELECT usuario, contrasena_hash FROM usuarios WHERE usuario = ?";
        try (Connection conexion = DatabaseConnection.getConnection();
             PreparedStatement consulta = conexion.prepareStatement(sql)) {
            consulta.setString(1, usuario);
            try (ResultSet filas = consulta.executeQuery()) {
                if (filas.next()) {
                    return Optional.of(new Cuenta(filas.getString("usuario"), filas.getString("contrasena_hash")));
                }
                return Optional.empty();
            }
        }
    }

    public boolean hayCuentas() throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            return hayCuentas(conexion);
        }
    }

    private boolean hayCuentas(Connection conexion) throws SQLException {
        try (PreparedStatement consulta = conexion.prepareStatement("SELECT 1 FROM usuarios LIMIT 1");
             ResultSet filas = consulta.executeQuery()) {
            return filas.next();
        }
    }

    public boolean crearPrimeraCuenta(String usuario, String hash) throws SQLException {
        try (Connection conexion = DatabaseConnection.getConnection()) {
            // MySQL libera el bloqueo al cerrar esta conexión física. Serializa el alta entre instancias.
            try (PreparedStatement consulta = conexion.prepareStatement(
                    "SELECT GET_LOCK('hosp_sena:cuenta-inicial', 5)");
                 ResultSet filas = consulta.executeQuery()) {
                if (!filas.next() || filas.getInt(1) != 1) {
                    throw new SQLException("No se pudo bloquear la configuración inicial");
                }
            }
            if (hayCuentas(conexion)) {
                return false;
            }
            try (PreparedStatement consulta = conexion.prepareStatement(
                    "INSERT INTO usuarios (usuario, contrasena_hash) VALUES (?, ?)")) {
                consulta.setString(1, usuario);
                consulta.setString(2, hash);
                return consulta.executeUpdate() == 1;
            }
        }
    }

    public record Cuenta(String usuario, String hash) {}
}
