package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.service.RelojAgenda;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dev/reloj")
@Profile("dev & !prod & !production")
@ConditionalOnProperty(name = "hosp.time-injection.enabled", havingValue = "true")
public class ControlRelojDesarrollo {
    private final RelojAgenda reloj;
    private final byte[] credencial;

    public ControlRelojDesarrollo(RelojAgenda reloj,
            @Value("${HOSP_TIME_INJECTION_TOKEN:}") String token,
            @Value("${server.address:}") String direccion) {
        if (!"127.0.0.1".equals(direccion) || token.strip().length() < 32) {
            throw new IllegalStateException("El control de desarrollo requiere enlace local y una clave de al menos 32 caracteres.");
        }
        this.reloj = reloj;
        this.credencial = ("Bearer " + token).getBytes(StandardCharsets.UTF_8);
    }

    @PutMapping
    public ResponseEntity<ApiResponse<Void>> aplicar(@RequestHeader(value = "Authorization", defaultValue = "") String clave,
            @RequestBody Seleccion seleccion) {
        if (!autorizada(clave)) return denegada();
        LocalDateTime fecha = seleccion == null ? null : seleccion.fechaHora();
        if (fecha == null || fecha.getYear() < 1000 || fecha.getYear() > 9999) {
            throw new ValidacionException("Selecciona una fecha y hora válidas de Bogotá.");
        }
        reloj.fijar(fecha);
        return ResponseEntity.ok(new ApiResponse<>(true, "Simulación aplicada", null));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> restablecer(@RequestHeader(value = "Authorization", defaultValue = "") String clave) {
        if (!autorizada(clave)) return denegada();
        reloj.restablecer();
        return ResponseEntity.ok(new ApiResponse<>(true, "Hora real restablecida", null));
    }

    private boolean autorizada(String clave) {
        return MessageDigest.isEqual(credencial, clave.getBytes(StandardCharsets.UTF_8));
    }

    private static ResponseEntity<ApiResponse<Void>> denegada() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ApiResponse<>(false, "Clave de desarrollo incorrecta.", null));
    }

    public record Seleccion(LocalDateTime fechaHora) {}
}
