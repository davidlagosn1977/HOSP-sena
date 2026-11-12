package com.hosp.sena.dto;

import com.hosp.sena.model.Cita;
import java.time.LocalDateTime;

// fechaHora se expresa en hora local de Colombia (America/Bogota), sin offset.
public record CitaSolicitudDTO(LocalDateTime fechaHora, int duracionMinutos, String motivo,
        String tipoCita, String estado, String observaciones, int idPaciente, int idMedico,
        int idEspecialidad) {
    public Cita aCita(Integer id) {
        Cita cita = new Cita(fechaHora, duracionMinutos, motivo, tipoCita, estado,
                observaciones, idPaciente, idMedico);
        cita.setIdCita(id);
        return cita;
    }
}
