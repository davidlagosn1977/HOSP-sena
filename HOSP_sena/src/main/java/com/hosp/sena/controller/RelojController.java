package com.hosp.sena.controller;

import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.service.RelojAgenda;
import java.util.Optional;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RelojController {
    private final RelojAgenda reloj;
    private final boolean habilitado;

    public RelojController(RelojAgenda reloj, Optional<ControlRelojDesarrollo> control) {
        this.reloj = reloj;
        this.habilitado = control.isPresent();
    }

    @GetMapping("/api/reloj")
    public ResponseEntity<ApiResponse<RelojAgenda.Referencia>> consultar() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new ApiResponse<>(true, "Referencia temporal de la agenda", reloj.referencia(habilitado)));
    }
}
