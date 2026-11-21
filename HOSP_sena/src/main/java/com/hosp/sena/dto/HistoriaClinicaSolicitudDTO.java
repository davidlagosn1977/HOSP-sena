package com.hosp.sena.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.hosp.sena.exception.ValidacionException;
import tools.jackson.databind.JsonNode;

public record HistoriaClinicaSolicitudDTO(int idCita, String antecedentes, String observaciones) {
    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public static HistoriaClinicaSolicitudDTO desdeJson(JsonNode cuerpo) {
        validarObjeto(cuerpo);
        return new HistoriaClinicaSolicitudDTO(entero(cuerpo, "idCita"),
                texto(cuerpo, "antecedentes", false), texto(cuerpo, "observaciones", false));
    }

    // Validación del contrato JSON compartida con la solicitud de corrección.
    static void validarObjeto(JsonNode cuerpo) {
        if (cuerpo == null || !cuerpo.isObject()) {
            throw new ValidacionException("La solicitud debe ser un objeto JSON");
        }
    }

    static int entero(JsonNode cuerpo, String campo) {
        JsonNode valor = cuerpo.get(campo);
        if (valor == null || !valor.isIntegralNumber() || !valor.canConvertToInt()) {
            throw new ValidacionException("El campo " + campo + " debe ser un número entero");
        }
        return valor.intValue();
    }

    static String texto(JsonNode cuerpo, String campo, boolean obligatorio) {
        JsonNode valor = cuerpo.get(campo);
        if (valor == null && obligatorio) {
            throw new ValidacionException("El campo " + campo + " debe estar presente en el JSON");
        }
        if (valor == null || valor.isNull()) return null;
        if (!valor.isString()) throw new ValidacionException("El campo " + campo + " debe ser texto o null");
        return valor.stringValue();
    }
}
