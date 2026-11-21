package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.dto.HistoriaClinicaCorreccionDTO;
import com.hosp.sena.dto.HistoriaClinicaRespuestaDTO;
import com.hosp.sena.dto.HistoriaClinicaSolicitudDTO;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.service.HistoriaClinicaService;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/historias-clinicas")
public class HistoriaClinicaController {
    private final HistoriaClinicaService servicio;

    public HistoriaClinicaController(HistoriaClinicaService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ApiResponse<List<HistoriaClinicaRespuestaDTO.Resumen>> listar(
            @RequestParam(value = "idPaciente", required = false) String idPaciente) throws SQLException {
        Integer paciente = null;
        if (idPaciente != null) {
            try {
                paciente = Integer.valueOf(idPaciente);
            } catch (NumberFormatException error) {
                throw new ValidacionException("idPaciente debe ser un número entero positivo");
            }
        }
        var historias = servicio.listar(paciente).stream().map(HistoriaClinicaRespuestaDTO.Resumen::de).toList();
        return new ApiResponse<>(true, "Historias clínicas consultadas correctamente", historias);
    }

    @GetMapping("/{id}")
    public ApiResponse<HistoriaClinicaRespuestaDTO.Detalle> buscar(@PathVariable("id") int id) throws SQLException {
        return new ApiResponse<>(true, "Historia clínica consultada correctamente",
                HistoriaClinicaRespuestaDTO.Detalle.de(servicio.buscarPorId(id)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<HistoriaClinicaRespuestaDTO.Registro> registrar(
            @RequestBody HistoriaClinicaSolicitudDTO solicitud) throws SQLException {
        var historia = servicio.registrar(solicitud.idCita(), solicitud.antecedentes(), solicitud.observaciones());
        return new ApiResponse<>(true, "Atención registrada correctamente", HistoriaClinicaRespuestaDTO.Registro.de(historia));
    }

    @GetMapping("/{id}/versiones")
    public ApiResponse<List<HistoriaClinicaRespuestaDTO.Version>> versiones(@PathVariable("id") int id) throws SQLException {
        var versiones = servicio.listarVersiones(id).stream().map(HistoriaClinicaRespuestaDTO.Version::de).toList();
        return new ApiResponse<>(true, "Versiones consultadas correctamente", versiones);
    }

    @PostMapping("/{id}/versiones")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<HistoriaClinicaRespuestaDTO.Correccion> corregir(@PathVariable("id") int id,
            @RequestBody HistoriaClinicaCorreccionDTO solicitud) throws SQLException {
        var version = servicio.registrarCorreccion(id, solicitud.idMedicoResponsable(), solicitud.motivoCorreccion(),
                solicitud.antecedentes(), solicitud.observaciones());
        return new ApiResponse<>(true, "Corrección registrada correctamente", HistoriaClinicaRespuestaDTO.Correccion.de(version));
    }
}
