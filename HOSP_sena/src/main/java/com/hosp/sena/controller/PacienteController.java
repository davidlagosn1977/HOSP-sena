package com.hosp.sena.controller;

import com.hosp.sena.model.Paciente;
import com.hosp.sena.service.PacienteService;
import java.sql.SQLException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import com.hosp.sena.dto.PacienteRegistroDTO;
import org.springframework.web.bind.annotation.PutMapping;
import com.hosp.sena.dto.PacienteActualizacionDTO;
import org.springframework.web.bind.annotation.DeleteMapping;
import com.hosp.sena.dto.ApiResponse;
import java.util.List;
import org.springframework.web.bind.annotation.RequestParam;
import com.hosp.sena.dto.PacienteResumenDTO;

@RestController
@RequestMapping("/api/pacientes")
public class PacienteController {

    private final PacienteService pacienteService;

    public PacienteController(PacienteService pacienteService) {
        this.pacienteService = pacienteService;
    }

    @GetMapping("/{id}")
    public ApiResponse<Paciente> buscarPorId(@PathVariable("id") int id)
            throws SQLException {

        Paciente paciente = pacienteService.buscarPorId(id);

        return new ApiResponse<>(
                true,
                "Paciente consultado correctamente",
                paciente
        );
    }
    
    @GetMapping
    public ApiResponse<List<Paciente>> listar()
            throws SQLException {

        List<Paciente> pacientes = pacienteService.listar();

        return new ApiResponse<>(
                true,
                "Pacientes consultados correctamente",
                pacientes
        );
    }
    
    //verificar
    @GetMapping("/verificar")
    public ApiResponse<PacienteResumenDTO> verificarPaciente(
            @RequestParam String tipoDocumento,
            @RequestParam String documento)
            throws SQLException {

        Paciente paciente = pacienteService.buscarPorDocumento(
                tipoDocumento,
                documento
        );

        PacienteResumenDTO resumen = null;

        if (paciente != null) {
            resumen = new PacienteResumenDTO();

            resumen.setIdPaciente(paciente.getIdPaciente());
            resumen.setTipoDocumento(paciente.getTipoDocumento());
            resumen.setDocumento(paciente.getDocumento());
            resumen.setNombres(paciente.getNombres());
            resumen.setApellidos(paciente.getApellidos());
            resumen.setTelefono(paciente.getTelefono());
            resumen.setEmail(paciente.getEmail());
            resumen.setEstado(paciente.getEstado());
        }

        return new ApiResponse<>(
                true,
                paciente != null
                        ? "Coincidencia encontrada"
                        : "No se encontró coincidencia",
                resumen
        );
    }//end verificar

    
    @PostMapping
    public ApiResponse<Void> registrar(@RequestBody PacienteRegistroDTO dto)
            throws SQLException {

        Paciente paciente = new Paciente();

        paciente.setTipoDocumento(dto.getTipoDocumento());
        paciente.setDocumento(dto.getDocumento());
        paciente.setNombres(dto.getNombres());
        paciente.setApellidos(dto.getApellidos());
        paciente.setFechaNacimiento(dto.getFechaNacimiento());
        paciente.setGenero(dto.getGenero());
        paciente.setTelefono(dto.getTelefono());
        paciente.setDireccion(dto.getDireccion());
        paciente.setEmail(dto.getEmail());
        paciente.setEstado(dto.getEstado());

        pacienteService.registrar(paciente);

        return new ApiResponse<>(
                true,
                "Paciente registrado correctamente",
                null
        );
    }
    
    @PutMapping("/{id}")
    public ApiResponse<Void> actualizar(@PathVariable("id") int id,
                                        @RequestBody PacienteActualizacionDTO dto)
            throws SQLException {

        Paciente paciente = new Paciente();

        paciente.setIdPaciente(id);
        paciente.setTipoDocumento(dto.getTipoDocumento());
        paciente.setDocumento(dto.getDocumento());
        paciente.setNombres(dto.getNombres());
        paciente.setApellidos(dto.getApellidos());
        paciente.setFechaNacimiento(dto.getFechaNacimiento());
        paciente.setGenero(dto.getGenero());
        paciente.setTelefono(dto.getTelefono());
        paciente.setDireccion(dto.getDireccion());
        paciente.setEmail(dto.getEmail());
        paciente.setEstado(dto.getEstado());

        pacienteService.actualizar(paciente);

        return new ApiResponse<>(
                true,
                "Paciente actualizado correctamente",
                null
        );
    }
    
    @DeleteMapping("/{id}")
    public ApiResponse<Void> eliminar(@PathVariable("id") int id)
            throws SQLException {

        pacienteService.actualizarEstado(id, "Inactivo");

        return new ApiResponse<>(
                true,
                "Paciente desactivado correctamente",
                null
        );
    }
}