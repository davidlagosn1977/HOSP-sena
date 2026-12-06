package com.hosp.sena.service;

import com.hosp.sena.dao.ReporteDAO;
import com.hosp.sena.dto.ReporteDTO;
import com.hosp.sena.exception.ValidacionException;
import java.sql.SQLException;
import java.time.LocalDate;
import org.springframework.stereotype.Service;

@Service
public class ReporteService {
    private static final LocalDate FECHA_MINIMA = LocalDate.of(1000, 1, 1);
    private static final LocalDate FECHA_MAXIMA = LocalDate.of(9999, 12, 31);
    private final ReporteDAO dao;

    public ReporteService(ReporteDAO dao) {
        this.dao = dao;
    }

    public ReporteDTO consultar(LocalDate desde, LocalDate hasta, Integer idMedico) throws SQLException {
        if ((desde == null) != (hasta == null)) {
            throw new ValidacionException("Indica las dos fechas del período");
        }
        if (desde != null && (desde.isAfter(hasta) || desde.isBefore(FECHA_MINIMA) || hasta.isAfter(FECHA_MAXIMA))) {
            throw new ValidacionException("Selecciona un rango de fechas válido");
        }
        if (idMedico != null && idMedico < 1) {
            throw new ValidacionException("El ID del médico debe ser positivo");
        }
        return dao.consultar(desde, hasta, idMedico);
    }
}
