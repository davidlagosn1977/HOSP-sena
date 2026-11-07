package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.dto.MedicoRespuestaDTO;
import com.hosp.sena.dto.MedicoSolicitudDTO;
import com.hosp.sena.service.MedicoService;
import java.sql.SQLException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/medicos")
public class MedicoController {
    private final MedicoService servicio;

    public MedicoController(MedicoService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ApiResponse<List<MedicoRespuestaDTO>> listar() throws SQLException {
        var medicos = servicio.listar().stream().map(MedicoRespuestaDTO::de).toList();
        return new ApiResponse<>(true, "Médicos consultados correctamente", medicos);
    }

    @GetMapping("/{id}")
    public ApiResponse<MedicoRespuestaDTO> buscar(@PathVariable("id") int id) throws SQLException {
        return new ApiResponse<>(true, "Médico consultado correctamente",
                MedicoRespuestaDTO.de(servicio.buscarPorId(id)));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Integer> registrar(@RequestBody MedicoSolicitudDTO solicitud) throws SQLException {
        int id = servicio.registrar(solicitud.aMedico(0));
        return new ApiResponse<>(true, "Médico registrado correctamente", id);
    }

    @PutMapping("/{id}")
    public ApiResponse<Void> actualizar(@PathVariable("id") int id,
            @RequestBody MedicoSolicitudDTO solicitud) throws SQLException {
        servicio.actualizar(solicitud.aMedico(id));
        return new ApiResponse<>(true, "Médico actualizado correctamente", null);
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> desactivar(@PathVariable("id") int id) throws SQLException {
        servicio.desactivar(id);
        return new ApiResponse<>(true, "Médico desactivado correctamente", null);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ApiResponse<Void> solicitudInvalida() {
        return new ApiResponse<>(false, "El cuerpo JSON o el identificador no es válido", null);
    }
}