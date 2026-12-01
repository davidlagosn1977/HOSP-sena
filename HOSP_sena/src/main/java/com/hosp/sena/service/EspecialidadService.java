package com.hosp.sena.service;

import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.RecursoNoEncontradoException;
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

    public List<Especialidad> listar(boolean todas) throws SQLException {
        return especialidadDAO.listar(todas);
    }

    public Especialidad registrar(Especialidad entrada) throws SQLException {
        Especialidad e = validar(0, entrada);
        try {
            int id = especialidadDAO.insertar(e);
            return new Especialidad(id, e.nombre(), e.descripcion(), e.estado());
        } catch (SQLException ex) {
            throw traducir(ex);
        }
    }

    public Especialidad actualizar(int id, Especialidad entrada) throws SQLException {
        if (id < 1) throw new ValidacionException("El ID debe ser positivo");
        Especialidad e = validar(id, entrada);
        try {
            if (!especialidadDAO.actualizar(e)) throw new RecursoNoEncontradoException("Especialidad no encontrada");
            return e;
        } catch (SQLException ex) {
            throw traducir(ex);
        }
    }

    private SQLException traducir(SQLException ex) {
        if (ex.getErrorCode() == 1062) throw new ConflictoException("Ya existe una especialidad con ese nombre");
        return ex;
    }

    private Especialidad validar(int id, Especialidad entrada) {
        if (entrada == null || entrada.nombre() == null || entrada.nombre().isBlank())
            throw new ValidacionException("El nombre es obligatorio");
        String nombre = entrada.nombre().strip();
        String descripcion = entrada.descripcion() == null ? "" : entrada.descripcion().strip();
        if (nombre.codePointCount(0, nombre.length()) > 100)
            throw new ValidacionException("El nombre admite hasta 100 caracteres");
        if (descripcion.codePointCount(0, descripcion.length()) > 255)
            throw new ValidacionException("La descripción admite hasta 255 caracteres");
        if (!"Activo".equals(entrada.estado()) && !"Inactivo".equals(entrada.estado()))
            throw new ValidacionException("El estado debe ser Activo o Inactivo");
        return new Especialidad(id, nombre, descripcion.isEmpty() ? null : descripcion, entrada.estado());
    }
}