package com.hosp.sena.model;

import java.time.LocalDateTime;

public record HistoriaClinicaVersion(Integer idVersion, int idHistoria, int numeroVersion,
        LocalDateTime fechaModificacion, String motivoCorreccion, int idMedicoResponsable,
        String antecedentes, String observaciones) {
}
