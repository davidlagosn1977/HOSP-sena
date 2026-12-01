package com.hosp.sena.dto;

import java.util.List;

public record ReporteDTO(
        ConteoPersonas pacientes,
        ConteoPersonas medicos,
        List<ConteoEspecialidad> medicosPorEspecialidad,
        ConteoCitas citas) {

    public record ConteoPersonas(long activos, long inactivos) {}
    public record ConteoEspecialidad(int idEspecialidad, String nombre, long activos) {}
    public record ConteoCitas(long total, List<ConteoEstado> porEstado) {}
    public record ConteoEstado(String estado, long cantidad) {}
}
