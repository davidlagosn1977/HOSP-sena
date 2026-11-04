package com.hosp.sena.service;

import com.hosp.sena.dao.EspecialidadDAO;
import com.hosp.sena.model.Especialidad;
import java.sql.SQLException;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class EspecialidadService {
    private final EspecialidadDAO especialidadDAO;

    public EspecialidadService(EspecialidadDAO especialidadDAO) {
        this.especialidadDAO = especialidadDAO;
    }

    public List<Especialidad> listarActivas() throws SQLException {
        return especialidadDAO.listarActivas();
    }
}