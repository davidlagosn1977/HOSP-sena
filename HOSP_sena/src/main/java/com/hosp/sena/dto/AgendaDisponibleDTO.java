package com.hosp.sena.dto;

import java.time.LocalDateTime;

public record AgendaDisponibleDTO(int idMedico, String nombres, String apellidos,
        int idEspecialidad, LocalDateTime fechaHoraInicio, LocalDateTime fechaHoraFin) {
}
