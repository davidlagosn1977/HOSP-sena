package com.hosp.sena.dto;

import com.hosp.sena.model.Medico;

public record MedicoRespuestaDTO(int idMedico, String nombres, String apellidos, String tipoDocumento,
        String numeroDocumento, String telefono, String email, String estado, int idEspecialidad) {
    public static MedicoRespuestaDTO de(Medico medico) {
        return new MedicoRespuestaDTO(medico.idMedico(), medico.nombres(), medico.apellidos(),
                medico.tipoDocumento(), medico.numeroDocumento(), medico.telefono(), medico.email(),
                medico.estado(), medico.idEspecialidad());
    }
}