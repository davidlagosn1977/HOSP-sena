package com.hosp.sena.model;

public record Medico(int idMedico, String nombres, String apellidos, String tipoDocumento,
                     String numeroDocumento, String telefono, String email, String estado,
                     int idEspecialidad) {
}