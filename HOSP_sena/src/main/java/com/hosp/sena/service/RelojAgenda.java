package com.hosp.sena.service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.springframework.stereotype.Component;

@Component
public final class RelojAgenda {
    public static final ZoneId ZONA = ZoneId.of("America/Bogota");
    private final Clock real = Clock.system(ZONA);
    private Clock actual = real;
    private long revision;

    public synchronized LocalDateTime ahora() {
        return LocalDateTime.now(actual);
    }

    public synchronized void fijar(LocalDateTime fechaHora) {
        actual = Clock.fixed(fechaHora.atZone(ZONA).toInstant(), ZONA);
        revision++;
    }

    public synchronized void restablecer() {
        actual = real;
        revision++;
    }

    public synchronized Referencia referencia(boolean habilitado) {
        return new Referencia(actual.millis(), ZONA.getId(), actual != real, habilitado, revision);
    }

    public record Referencia(long instante, String zona, boolean simulado, boolean habilitado, long revision) {}
}
