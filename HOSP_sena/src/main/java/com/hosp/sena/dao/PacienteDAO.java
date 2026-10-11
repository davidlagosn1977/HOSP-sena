/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.hosp.sena.dao;
import com.hosp.sena.config.DatabaseConnection;
import com.hosp.sena.model.Paciente;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class PacienteDAO {
        public Paciente buscarPorId(int idPaciente) throws SQLException {

        String sql = "SELECT * FROM pacientes WHERE id_paciente = ?";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setInt(1, idPaciente);

            try (ResultSet resultSet = statement.executeQuery()) {

                if (resultSet.next()) {

                    Paciente paciente = new Paciente();

                    paciente.setIdPaciente(resultSet.getInt("id_paciente"));
                    paciente.setTipoDocumento(resultSet.getString("tipo_documento"));
                    paciente.setDocumento(resultSet.getString("documento"));
                    paciente.setNombres(resultSet.getString("nombres"));
                    paciente.setApellidos(resultSet.getString("apellidos"));
                    paciente.setFechaNacimiento(
                            resultSet.getDate("fecha_nacimiento").toLocalDate()
                    );
                    paciente.setGenero(resultSet.getString("genero"));
                    paciente.setTelefono(resultSet.getString("telefono"));
                    paciente.setDireccion(resultSet.getString("direccion"));
                    paciente.setEmail(resultSet.getString("email"));
                    paciente.setEstado(resultSet.getString("estado"));

                    return paciente;
                }

                return null;
            }
        }
    }
    //fin buscar por id
        
    //inicio listar
        
    public List<Paciente> listar() throws SQLException {

    String sql = "SELECT * FROM pacientes";
    List<Paciente> pacientes = new ArrayList<>();

    try (Connection connection = DatabaseConnection.getConnection();
         PreparedStatement statement = connection.prepareStatement(sql);
         ResultSet resultSet = statement.executeQuery()) {

            while (resultSet.next()) {

                Paciente paciente = new Paciente();

                paciente.setIdPaciente(resultSet.getInt("id_paciente"));
                paciente.setTipoDocumento(resultSet.getString("tipo_documento"));
                paciente.setDocumento(resultSet.getString("documento"));
                paciente.setNombres(resultSet.getString("nombres"));
                paciente.setApellidos(resultSet.getString("apellidos"));
                paciente.setFechaNacimiento(
                        resultSet.getDate("fecha_nacimiento").toLocalDate()
                );
                paciente.setGenero(resultSet.getString("genero"));
                paciente.setTelefono(resultSet.getString("telefono"));
                paciente.setDireccion(resultSet.getString("direccion"));
                paciente.setEmail(resultSet.getString("email"));
                paciente.setEstado(resultSet.getString("estado"));

                pacientes.add(paciente);
            }
        }

        return pacientes;
    }
    
    //fin listar 
     
    //inicio guardar 
    public void guardar(Paciente paciente) throws SQLException {

    String sql = "INSERT INTO pacientes ("
            + "tipo_documento, documento, nombres, apellidos, "
            + "fecha_nacimiento, genero, telefono, direccion, "
            + "email, estado"
            + ") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
    
        try (Connection connection = DatabaseConnection.getConnection();
         PreparedStatement statement = connection.prepareStatement(sql)) {

        statement.setString(1, paciente.getTipoDocumento());
        statement.setString(2, paciente.getDocumento());
        statement.setString(3, paciente.getNombres());
        statement.setString(4, paciente.getApellidos());
        statement.setDate(5, java.sql.Date.valueOf(paciente.getFechaNacimiento()));
        statement.setString(6, paciente.getGenero());
        statement.setString(7, paciente.getTelefono());
        statement.setString(8, paciente.getDireccion());
        statement.setString(9, paciente.getEmail());
        statement.setString(10, paciente.getEstado());

        statement.executeUpdate();
        }
    }   
    //fin guardar
    
    //actualizar
    public void actualizar(Paciente paciente) throws SQLException {

    String sql = "UPDATE pacientes SET "
            + "tipo_documento = ?, "
            + "documento = ?, "
            + "nombres = ?, "
            + "apellidos = ?, "
            + "fecha_nacimiento = ?, "
            + "genero = ?, "
            + "telefono = ?, "
            + "direccion = ?, "
            + "email = ?, "
            + "estado = ? "
            + "WHERE id_paciente = ?";

    try (Connection connection = DatabaseConnection.getConnection();
         PreparedStatement statement = connection.prepareStatement(sql)) {

        statement.setString(1, paciente.getTipoDocumento());
        statement.setString(2, paciente.getDocumento());
        statement.setString(3, paciente.getNombres());
        statement.setString(4, paciente.getApellidos());
        statement.setDate(5, java.sql.Date.valueOf(paciente.getFechaNacimiento()));
        statement.setString(6, paciente.getGenero());
        statement.setString(7, paciente.getTelefono());
        statement.setString(8, paciente.getDireccion());
        statement.setString(9, paciente.getEmail());
        statement.setString(10, paciente.getEstado());
        statement.setInt(11, paciente.getIdPaciente());

        statement.executeUpdate();
        }
    }
//fin acutualizar 
    
    //gestion de estado 
    public void actualizarEstado(int idPaciente, String estado) throws SQLException {

    String sql = "UPDATE pacientes SET estado = ? WHERE id_paciente = ?";

    try (Connection connection = DatabaseConnection.getConnection();
         PreparedStatement statement = connection.prepareStatement(sql)) {

        statement.setString(1, estado);
        statement.setInt(2, idPaciente);

        statement.executeUpdate();
        }
    }   
    //fin gestion de estado 

    //validacion de duplicidad
    public boolean existePorDocumento(String tipoDocumento, String documento)
        throws SQLException {

    String sql = "SELECT 1 FROM pacientes "
            + "WHERE tipo_documento = ? AND documento = ?";

    try (Connection connection = DatabaseConnection.getConnection();
         PreparedStatement statement = connection.prepareStatement(sql)) {

        statement.setString(1, tipoDocumento);
        statement.setString(2, documento);

        try (ResultSet resultSet = statement.executeQuery()) {

            return resultSet.next();
            }
        }
    }//fin validacion de duplicidad
    
    
    //busca coincidencias al momento de hacer registro
    public Paciente buscarPorDocumento(String tipoDocumento, String documento)
        throws SQLException {

        String sql = "SELECT * FROM pacientes "
                + "WHERE tipo_documento = ? AND documento = ?";

        try (Connection connection = DatabaseConnection.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {

            statement.setString(1, tipoDocumento);
            statement.setString(2, documento);

            try (ResultSet resultSet = statement.executeQuery()) {

                if (resultSet.next()) {

                    Paciente paciente = new Paciente();

                    paciente.setIdPaciente(resultSet.getInt("id_paciente"));
                    paciente.setTipoDocumento(resultSet.getString("tipo_documento"));
                    paciente.setDocumento(resultSet.getString("documento"));
                    paciente.setNombres(resultSet.getString("nombres"));
                    paciente.setApellidos(resultSet.getString("apellidos"));
                    paciente.setFechaNacimiento(
                            resultSet.getDate("fecha_nacimiento").toLocalDate()
                    );
                    paciente.setGenero(resultSet.getString("genero"));
                    paciente.setTelefono(resultSet.getString("telefono"));
                    paciente.setDireccion(resultSet.getString("direccion"));
                    paciente.setEmail(resultSet.getString("email"));
                    paciente.setEstado(resultSet.getString("estado"));

                    return paciente;
                }

                return null;
            }
        }
    }//fin buscar por documento 
    //fin busca coincidencias al momento de hacer registro
  
}//fin paciente dao
