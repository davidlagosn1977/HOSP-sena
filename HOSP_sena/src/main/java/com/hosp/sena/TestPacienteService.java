package com.hosp.sena;

import com.hosp.sena.exception.RecursoNoEncontradoException;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.model.Paciente;
import com.hosp.sena.service.PacienteService;
import java.time.LocalDate;

public class TestPacienteService {

    public static void main(String[] args) {

        PacienteService pacienteService = new PacienteService();

        Paciente paciente = new Paciente();

        paciente.setIdPaciente(999);
        paciente.setTipoDocumento("CC");
        paciente.setDocumento("5555555555");
        paciente.setNombres("Paciente");
        paciente.setApellidos("No Existe");
        paciente.setFechaNacimiento(LocalDate.of(1990, 1, 1));
        paciente.setGenero("Masculino");
        paciente.setTelefono("3001234567");
        paciente.setDireccion("Direccion de prueba");
        paciente.setEmail("prueba@hosp.com");
        paciente.setEstado("Activo");

        try {

            pacienteService.actualizar(paciente);

            System.out.println(
                    "ERROR: se actualizó un paciente que no existe."
            );

        } catch (ValidacionException e) {

            System.out.println("Validación:");
            System.out.println(e.getMessage());

        } catch (RecursoNoEncontradoException e) {

            System.out.println("Recurso no encontrado:");
            System.out.println(e.getMessage());

        } catch (Exception e) {

            System.out.println("Error inesperado:");
            System.out.println(e.getMessage());
        }
    }
}