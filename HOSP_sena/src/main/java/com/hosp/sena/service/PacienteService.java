package com.hosp.sena.service;

import com.hosp.sena.dao.PacienteDAO;
import com.hosp.sena.model.Paciente;
import java.sql.SQLException;
import java.util.List;
import com.hosp.sena.exception.ValidacionException;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.RecursoNoEncontradoException;
import org.springframework.stereotype.Service;

@Service
public class PacienteService {

    private final PacienteDAO pacienteDAO;

    public PacienteService() {
        this.pacienteDAO = new PacienteDAO();
    }
    //buscar por id
    public Paciente buscarPorId(int idPaciente) throws SQLException {

    if (idPaciente <= 0) {
        throw new ValidacionException(
                "El ID del paciente no es válido"
        );
    }

    Paciente paciente = pacienteDAO.buscarPorId(idPaciente);

    if (paciente == null) {
        throw new RecursoNoEncontradoException(
                "Paciente no encontrado"
        );
    }

    return paciente;
}//fin buscar por id
    
    //listar
    public List<Paciente> listar() throws SQLException {

    return pacienteDAO.listar();
}//fin listar 
    
    
    //registrar 
   public void registrar(Paciente paciente) throws SQLException {

    validarPaciente(paciente);

    if (pacienteDAO.existePorDocumento(
            paciente.getTipoDocumento(),
            paciente.getDocumento())) {
        
        throw new ConflictoException(
                "Ya existe un paciente con ese tipo y numero de documento"
        );
        
    }

    pacienteDAO.guardar(paciente);

}//fin registrar paciente
    
    
    
    //actualiozar 
    public void actualizar(Paciente paciente) throws SQLException {

        validarPaciente(paciente);

        if (paciente.getIdPaciente() <= 0) {
            throw new ValidacionException(
                    "El ID del paciente no es valido"
            );
        }

        Paciente pacienteExistente =
                pacienteDAO.buscarPorId(paciente.getIdPaciente());

        if (pacienteExistente == null) {
            throw new RecursoNoEncontradoException(
                    "Paciente no encontrado"
            );
        }

        pacienteDAO.actualizar(paciente);
    }
    //fin actualizar 
    
    
    //actualizar estado
    public void actualizarEstado(int idPaciente, String estado) throws SQLException {

        if (idPaciente <= 0) {
            throw new ValidacionException(
                    "El Id del paciente no es valido"
            );
        }

        if (estado == null || estado.isBlank()) {
            throw new ValidacionException(
                    "El estado es obligatorio"
            );
        }

        if (!estado.equalsIgnoreCase("Activo")
                && !estado.equalsIgnoreCase("Inactivo")) {
            throw new ValidacionException(
                    "El estado debe ser Activo o Inactivo"
            );
        }

        Paciente pacienteExistente =
                pacienteDAO.buscarPorId(idPaciente);

        if (pacienteExistente == null) {
            throw new RecursoNoEncontradoException(
                    "Paciente no encontrado"
            );
        }

        pacienteDAO.actualizarEstado(idPaciente, estado);
    }
    //fin actualizar estado
    
    
    //validar paciente
    private void validarPaciente(Paciente paciente) {

    if (paciente == null) {
        throw new ValidacionException(
                "El paciente no puede ser nulo"
        );
    }

    if (paciente.getTipoDocumento() == null
            || paciente.getTipoDocumento().isBlank()) {
        throw new ValidacionException(
                "El tipo de documento es obligatorio."
        );
       
    }

    if (paciente.getDocumento() == null
            || paciente.getDocumento().isBlank()) {
        throw new ValidacionException(
                "El documento es obligatorio"
        );
     
    }

    if (paciente.getNombres() == null
            || paciente.getNombres().isBlank()) {
        throw new ValidacionException(
                "Los nombres son obligatorios"
        );
 
    }

    if (paciente.getApellidos() == null
            || paciente.getApellidos().isBlank()) {
        throw new ValidacionException(
                "Los apellidos son obligatorios "
        );
    }

    if (paciente.getFechaNacimiento() == null) {
        throw new ValidacionException(
                "La fecha de nacimiento es obligatoria"
        );
    }
    
    if (paciente.getFechaNacimiento().isAfter(java.time.LocalDate.now())) {
        throw new ValidacionException(
                "La fecha de nacimiento no puede ser futura"
        );
    }

    if (paciente.getGenero() == null
            || paciente.getGenero().isBlank()) {
        throw new ValidacionException(
                "El genero es obligatorio"
        );
    }
    

    //validacion de email
    if (paciente.getEmail() != null
        && !paciente.getEmail().isBlank()
        && !paciente.getEmail().matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$")) {
        
        throw new ValidacionException(
                "El email no tiene formato valido"
        );
    }
    
    
    //validar telefono 
    if (paciente.getTelefono() != null
        && !paciente.getTelefono().isBlank()
        && !paciente.getTelefono().matches("^[0-9+\\-\\s]{7,20}$")) {
        
        throw new ValidacionException(
                "El telefono no tiene formato valido"
        );
    }


    // VALIDACIÓN DE ESTADO
    if (paciente.getEstado() == null
            || paciente.getEstado().isBlank()) {
        throw new ValidacionException(
                "El estado es obligatorio"
        );
    }


    if (!paciente.getEstado().equalsIgnoreCase("Activo")
            && !paciente.getEstado().equalsIgnoreCase("Inactivo")) {
        throw new ValidacionException(
                "El estado debe ser Activo o Inactivo"
        );
        }//fin verificacion de estado activo o inactivo
    }//fin validar paciente 
      
    //existe por documento
    public boolean existePorDocumento(String tipoDocumento, String documento)
        throws SQLException {

        return pacienteDAO.existePorDocumento(tipoDocumento, documento);
    }//fin existe por documento
    
    
    //
    public Paciente buscarPorDocumento(String tipoDocumento, String documento)
        throws SQLException {

        return pacienteDAO.buscarPorDocumento(tipoDocumento, documento);
    }
    //
    
}//end pacienteService
