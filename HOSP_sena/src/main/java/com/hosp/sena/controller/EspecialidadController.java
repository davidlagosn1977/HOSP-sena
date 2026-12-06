package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.dto.EspecialidadSolicitud;
import com.hosp.sena.model.Especialidad;
import com.hosp.sena.service.EspecialidadService;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/especialidades")
public class EspecialidadController {
    private final EspecialidadService especialidadService;

    public EspecialidadController(EspecialidadService especialidadService) {
        this.especialidadService = especialidadService;
    }

    @GetMapping
    public ApiResponse<List<Especialidad>> listar(@RequestParam(defaultValue = "false") boolean incluirInactivas) throws SQLException {
        return new ApiResponse<>(true, incluirInactivas ? "Catálogo consultado correctamente" : "Especialidades activas consultadas correctamente",
                especialidadService.listar(incluirInactivas));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Especialidad> registrar(@RequestBody EspecialidadSolicitud entrada) throws SQLException {
        return new ApiResponse<>(true, "Especialidad registrada correctamente", especialidadService.registrar(entrada.comoEspecialidad(0)));
    }

    @PutMapping("/{id}")
    public ApiResponse<Especialidad> actualizar(@PathVariable int id, @RequestBody EspecialidadSolicitud entrada) throws SQLException {
        return new ApiResponse<>(true, "Especialidad actualizada correctamente", especialidadService.actualizar(id, entrada.comoEspecialidad(id)));
    }
}