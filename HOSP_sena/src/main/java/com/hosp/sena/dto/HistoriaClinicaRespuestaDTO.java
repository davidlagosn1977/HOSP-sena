package com.hosp.sena.dto;

import com.hosp.sena.model.HistoriaClinica;
import com.hosp.sena.model.HistoriaClinicaVersion;
import com.hosp.sena.service.HistoriaClinicaService;
import java.time.LocalDateTime;

// Agrupa los contratos de salida del módulo sin exponer entidades de persistencia.
public final class HistoriaClinicaRespuestaDTO {
    private HistoriaClinicaRespuestaDTO() {
    }

    public record Registro(int idHistoria, int idCita, String estadoCita) {
        public static Registro de(HistoriaClinica historia) {
            return new Registro(historia.idHistoria(), historia.idCita(), "Atendida");
        }
    }

    public record Correccion(int idVersion, int idHistoria, int numeroVersion) {
        public static Correccion de(HistoriaClinicaVersion version) {
            return new Correccion(version.idVersion(), version.idHistoria(), version.numeroVersion());
        }
    }

    public record Resumen(int idHistoria, int idCita, int idPaciente, int idMedico,
            LocalDateTime fechaCreacion, int numeroVersionVigente) {
        public static Resumen de(HistoriaClinicaService.ResumenHistoria historia) {
            return new Resumen(historia.idHistoria(), historia.idCita(), historia.idPaciente(),
                    historia.idMedico(), historia.fechaCreacion(), historia.numeroVersionVigente());
        }
    }

    public record Version(int numeroVersion, LocalDateTime fechaVersion, int idMedicoResponsable,
            String motivoCorreccion, String antecedentes, String observaciones) {
        public static Version de(HistoriaClinicaService.VersionClinica version) {
            return new Version(version.numeroVersion(), version.fechaVersion(), version.idMedicoResponsable(),
                    version.motivoCorreccion(), version.antecedentes(), version.observaciones());
        }
    }

    public record Detalle(int idHistoria, int idCita, int idPaciente, int idMedico,
            LocalDateTime fechaCreacion, Version versionVigente) {
        public static Detalle de(HistoriaClinicaService.DetalleHistoria historia) {
            return new Detalle(historia.idHistoria(), historia.idCita(), historia.idPaciente(),
                    historia.idMedico(), historia.fechaCreacion(), Version.de(historia.versionVigente()));
        }
    }
}
