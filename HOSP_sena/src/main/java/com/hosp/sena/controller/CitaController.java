package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.dto.AgendaDisponibleDTO;
import com.hosp.sena.dto.CitaSolicitudDTO;
import com.hosp.sena.dto.MedicoRespuestaDTO;
import com.hosp.sena.model.Cita;
import com.hosp.sena.service.CitaService;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestController
@RequestMapping("/api/citas")
public class CitaController {
    private final CitaService servicio;

    public CitaController(CitaService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ApiResponse<List<Cita>> listar(
            @RequestParam(value = "idMedico", required = false) Integer idMedico) throws SQLException {
        return new ApiResponse<>(true, "Citas consultadas correctamente", servicio.listar(idMedico));
    }

    @GetMapping("/{id}")
    public ApiResponse<Cita> buscar(@PathVariable("id") int id) throws SQLException {
        return new ApiResponse<>(true, "Cita consultada correctamente", servicio.buscarPorId(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Integer> registrar(@RequestBody CitaSolicitudDTO solicitud) throws SQLException {
        int id = servicio.registrar(solicitud.aCita(null), solicitud.idEspecialidad());
        return new ApiResponse<>(true, "Cita registrada correctamente", id);
    }

    @PutMapping("/{id}")
    public ApiResponse<Void> actualizar(@PathVariable("id") int id,
            @RequestBody CitaSolicitudDTO solicitud) throws SQLException {
        servicio.actualizar(solicitud.aCita(id), solicitud.idEspecialidad());
        return new ApiResponse<>(true, "Cita actualizada correctamente", null);
    }

    @GetMapping("/disponibilidad/medicos")
    public ApiResponse<List<MedicoRespuestaDTO>> medicosDisponibles(
            @RequestParam("idEspecialidad") int idEspecialidad,
            @RequestParam("idPaciente") int idPaciente,
            @RequestParam("fechaHora") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fechaHora,
            @RequestParam("duracionMinutos") int duracionMinutos,
            @RequestParam(value = "idCitaExcluir", required = false) Integer idCitaExcluir) throws SQLException {
        var medicos = servicio.medicosDisponibles(idEspecialidad, idPaciente, fechaHora,
                duracionMinutos, idCitaExcluir).stream().map(MedicoRespuestaDTO::de).toList();
        return new ApiResponse<>(true, "Médicos disponibles consultados correctamente", medicos);
    }

    @GetMapping("/disponibilidad/horarios")
    public ApiResponse<List<LocalDateTime>> horariosDisponibles(
            @RequestParam("idMedico") int idMedico,
            @RequestParam("idPaciente") int idPaciente,
            @RequestParam("fecha") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam("duracionMinutos") int duracionMinutos,
            @RequestParam(value = "idCitaExcluir", required = false) Integer idCitaExcluir) throws SQLException {
        return new ApiResponse<>(true, "Horarios disponibles consultados correctamente",
                servicio.horariosDisponibles(idMedico, idPaciente, fecha, duracionMinutos, idCitaExcluir));
    }

    @GetMapping("/disponibilidad/agenda")
    public ApiResponse<List<AgendaDisponibleDTO>> agendaDisponible(
            @RequestParam("idPaciente") int idPaciente,
            @RequestParam("idEspecialidad") int idEspecialidad,
            @RequestParam("fecha") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha,
            @RequestParam("duracionMinutos") int duracionMinutos,
            @RequestParam(value = "idCitaExcluir", required = false) Integer idCitaExcluir) throws SQLException {
        return new ApiResponse<>(true, "Agenda disponible consultada correctamente",
                servicio.agendaDisponible(idPaciente, idEspecialidad, fecha, duracionMinutos, idCitaExcluir));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
        MissingServletRequestParameterException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> solicitudInvalida() {
        return new ApiResponse<>(false, "El JSON, la fecha o los parámetros de la solicitud no son válidos", null);
    }
}
