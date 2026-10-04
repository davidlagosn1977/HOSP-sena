package com.hosp.sena;

import com.hosp.sena.dao.PacienteDAO;
import java.sql.SQLException;

public class TestPacienteDAO {

    public static void main(String[] args) {

        PacienteDAO pacienteDAO = new PacienteDAO();

        try {

            pacienteDAO.actualizarEstado(2, "Inactivo");

            System.out.println("Estado del paciente actualizado correctamente.");

        } catch (SQLException e) {

            System.out.println("Error al actualizar el estado del paciente.");
            e.printStackTrace();

        }
    }
}






