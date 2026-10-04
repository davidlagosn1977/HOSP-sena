/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.hosp.sena;

import com.hosp.sena.config.DatabaseConnection;
import java.sql.Connection;
import java.sql.SQLException;

public class TestDatabaseConnection {

    public static void main(String[] args) {

        try {
            Connection connection = DatabaseConnection.getConnection();

            System.out.println("Conexion exitosa a la base de datos");

            connection.close();

        } catch (SQLException e) {
            System.out.println("Error al conectar con la base de datos  :c");
            e.printStackTrace();
        }
    }
}