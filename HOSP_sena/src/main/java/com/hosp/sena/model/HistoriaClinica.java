package com.hosp.sena.model;

import java.time.LocalDateTime;

public record HistoriaClinica(Integer idHistoria, LocalDateTime fechaCreacion,
        String antecedentes, String observaciones, int idPaciente, int idMedico, int idCita) {
}
