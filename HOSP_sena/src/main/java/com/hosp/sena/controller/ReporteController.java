package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.dto.ReporteDTO;
import com.hosp.sena.service.ReporteService;
import java.sql.SQLException;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {
    private final ReporteService servicio;

    public ReporteController(ReporteService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ApiResponse<ReporteDTO> consultar(
            @RequestParam(value = "desde", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(value = "hasta", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
            @RequestParam(value = "idMedico", required = false) Integer idMedico) throws SQLException {
        return new ApiResponse<>(true, "Reporte consultado correctamente", servicio.consultar(desde, hasta, idMedico));
    }
}
