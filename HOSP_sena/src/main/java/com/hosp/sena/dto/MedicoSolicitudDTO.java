package com.hosp.sena.dto;

import com.hosp.sena.model.Medico;

public record MedicoSolicitudDTO(String nombres, String apellidos, String tipoDocumento,
        String numeroDocumento, String telefono, String email, String estado, int idEspecialidad) {
    public Medico aMedico(int idMedico) {
        return new Medico(idMedico, nombres, apellidos, tipoDocumento, numeroDocumento,
                telefono, email, estado, idEspecialidad);
    }
}