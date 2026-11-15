package com.hosp.sena.model;

import java.time.LocalDateTime;




public class Cita {

    private Integer idCita;
    private LocalDateTime fechaHora;
    private int duracionMinutos;
    private String motivo;
    private String tipoCita;
    private String estado;
    private String observaciones;
    private int idPaciente;
    private int idMedico; 
    
    

  

//getters & setters

    public Integer getIdCita() {
        return idCita;
    }

    public void setIdCita(Integer idCita) {
        this.idCita = idCita;
    }

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(LocalDateTime fechaHora) {
        this.fechaHora = fechaHora;
    }

    public int getDuracionMinutos() {
        return duracionMinutos;
    }

    public void setDuracionMinutos(int duracionMinutos) {
        this.duracionMinutos = duracionMinutos;
    }

    public String getMotivo() {
        return motivo;
    }

    public void setMotivo(String motivo) {
        this.motivo = motivo;
    }

    public String getTipoCita() {
        return tipoCita;
    }

    public void setTipoCita(String tipoCita) {
        this.tipoCita = tipoCita;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getObservaciones() {
        return observaciones;
    }

    public void setObservaciones(String observaciones) {
        this.observaciones = observaciones;
    }

    public int getIdPaciente() {
        return idPaciente;
    }

    public void setIdPaciente(int idPaciente) {
        this.idPaciente = idPaciente;
    }

    public int getIdMedico() {
        return idMedico;
    }

    public void setIdMedico(int idMedico) {
        this.idMedico = idMedico;
    }
    
// Constructores

public Cita() {
}

    public Cita(LocalDateTime fechaHora, int duracionMinutos, String motivo, 
            String tipoCita, String estado, String observaciones, 
            int idPaciente, int idMedico) {
        this.fechaHora = fechaHora;
        this.duracionMinutos = duracionMinutos;
        this.motivo = motivo;
        this.tipoCita = tipoCita;
        this.estado = estado;
        this.observaciones = observaciones;
        this.idPaciente = idPaciente;
        this.idMedico = idMedico;
    }



    
    
    

    

    





    
    
}
