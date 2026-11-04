package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.model.Especialidad;
import com.hosp.sena.service.EspecialidadService;
import java.sql.SQLException;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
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
    public ApiResponse<List<Especialidad>> listar() throws SQLException {
        return new ApiResponse<>(true, "Especialidades activas consultadas correctamente",
                especialidadService.listarActivas());
    }
}