package com.hosp.sena.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import tools.jackson.databind.JsonNode;

public record HistoriaClinicaCorreccionDTO(int idMedicoResponsable, String motivoCorreccion,
        String antecedentes, String observaciones) {
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static HistoriaClinicaCorreccionDTO desdeJson(JsonNode cuerpo) {
        HistoriaClinicaSolicitudDTO.validarObjeto(cuerpo);
        return new HistoriaClinicaCorreccionDTO(HistoriaClinicaSolicitudDTO.entero(cuerpo, "idMedicoResponsable"),
                HistoriaClinicaSolicitudDTO.texto(cuerpo, "motivoCorreccion", true),
                HistoriaClinicaSolicitudDTO.texto(cuerpo, "antecedentes", true),
                HistoriaClinicaSolicitudDTO.texto(cuerpo, "observaciones", true));
    }
}
