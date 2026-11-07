package com.hosp.sena.service;

import com.hosp.sena.dao.MedicoDAO;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.RecursoNoEncontradoException;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.model.Medico;
import java.sql.SQLException;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class MedicoService {
    private final MedicoDAO medicoDAO;

    public MedicoService(MedicoDAO medicoDAO) {
        this.medicoDAO = medicoDAO;
    }

    public List<Medico> listar() throws SQLException {
        return medicoDAO.listar();
    }

    public Medico buscarPorId(int idMedico) throws SQLException {
        validarId(idMedico);
        Medico medico = medicoDAO.buscarPorId(idMedico);
        if (medico == null) {
            throw new RecursoNoEncontradoException("Médico no encontrado");
        }
        return medico;
    }

    public int registrar(Medico medico) throws SQLException {
        validar(medico);
        try {
            int idMedico = medicoDAO.guardar(medico);
            if (idMedico == 0) {
                throw especialidadNoDisponible();
            }
            return idMedico;
        } catch (SQLException error) {
            throw traducirError(error);
        }
    }

    public void actualizar(Medico medico) throws SQLException {
        validar(medico);
        validarId(medico.idMedico());
        try {
            if (!medicoDAO.actualizar(medico)) {
                buscarPorId(medico.idMedico());
                throw especialidadNoDisponible();
            }
        } catch (SQLException error) {
            throw traducirError(error);
        }
    }

    public void desactivar(int idMedico) throws SQLException {
        validarId(idMedico);
        if (!medicoDAO.desactivar(idMedico)) {
            throw new RecursoNoEncontradoException("Médico no encontrado");
        }
    }

    private static ValidacionException especialidadNoDisponible() {
        return new ValidacionException("La especialidad debe existir y estar activa");
    }

    private static SQLException traducirError(SQLException error) {
        // El índice único compuesto decide también ante escrituras simultáneas.
        if (error.getErrorCode() == 1062) {
            throw new ConflictoException("Ya existe un médico con ese tipo y número de documento");
        }
        return error;
    }

    private static void validarId(int idMedico) {
        if (idMedico <= 0) {
            throw new ValidacionException("El ID del médico debe ser positivo");
        }
    }

    private static void validar(Medico medico) {
        if (medico == null) {
            throw new ValidacionException("El médico es obligatorio");
        }
        validarTexto(medico.nombres(), "Nombres", 100);
        validarTexto(medico.apellidos(), "Apellidos", 100);
        validarTexto(medico.tipoDocumento(), "Tipo de documento", 20);
        validarTexto(medico.numeroDocumento(), "Número de documento", 30);
        if (!"Activo".equals(medico.estado()) && !"Inactivo".equals(medico.estado())) {
            throw new ValidacionException("El estado debe ser Activo o Inactivo");
        }
        if (medico.idEspecialidad() <= 0) {
            throw especialidadNoDisponible();
        }
        validarLongitud(medico.telefono(), "Teléfono", 20);
        validarLongitud(medico.email(), "Correo", 100);
    }

    private static void validarTexto(String valor, String campo, int maximo) {
        if (valor == null || valor.isBlank()) {
            throw new ValidacionException(campo + " es obligatorio");
        }
        validarLongitud(valor, campo, maximo);
    }

    private static void validarLongitud(String valor, String campo, int maximo) {
        if (valor != null && valor.codePointCount(0, valor.length()) > maximo) {
            throw new ValidacionException(campo + " supera el máximo de " + maximo + " caracteres");
        }
    }
}