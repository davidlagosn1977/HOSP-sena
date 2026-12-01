package com.hosp.sena.dto;

import com.hosp.sena.model.Especialidad;

public record EspecialidadSolicitud(String nombre, String descripcion, String estado) {
    public Especialidad comoEspecialidad(int id) {
        return new Especialidad(id, nombre, descripcion, estado);
    }
}