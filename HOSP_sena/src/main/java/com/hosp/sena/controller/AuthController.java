package com.hosp.sena.controller;

import com.hosp.sena.dao.UsuarioDAO;
import com.hosp.sena.dto.ApiResponse;
import com.hosp.sena.exception.ConflictoException;
import com.hosp.sena.exception.ValidacionException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.Principal;
import java.sql.SQLException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UsuarioDAO usuarios;
    private final PasswordEncoder codificador;
    private final String claveInicial;

    public AuthController(UsuarioDAO usuarios, PasswordEncoder codificador,
            @Value("${HOSP_CLAVE_CONFIGURACION:}") String claveInicial) {
        this.usuarios = usuarios;
        this.codificador = codificador;
        this.claveInicial = claveInicial;
    }

    @GetMapping("/configuracion")
    public ApiResponse<Configuracion> configuracion() throws SQLException {
        boolean creada = usuarios.hayCuentas();
        return new ApiResponse<>(true, "Configuración consultada",
                new Configuracion(creada, !creada && claveHabilitada()));
    }

    @PostMapping("/configuracion")
    public ResponseEntity<ApiResponse<Void>> crearCuenta(@RequestBody CuentaInicial cuenta) throws SQLException {
        if (!claveHabilitada() || cuenta.claveConfiguracion() == null
                || !MessageDigest.isEqual(claveInicial.getBytes(StandardCharsets.UTF_8),
                        cuenta.claveConfiguracion().getBytes(StandardCharsets.UTF_8))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ApiResponse<>(false, "La clave de configuración es incorrecta o está deshabilitada", null));
        }

        String usuario = cuenta.usuario() == null ? "" : cuenta.usuario().strip();
        if (usuario.isBlank() || usuario.codePointCount(0, usuario.length()) > 80
                || usuario.codePoints().anyMatch(Character::isISOControl)) {
            throw new ValidacionException("Introduce un usuario válido de hasta 80 caracteres");
        }
        String contrasena = cuenta.contrasena() == null ? "" : cuenta.contrasena();
        int longitud = contrasena.codePointCount(0, contrasena.length());
        if (contrasena.isBlank() || longitud < 15 || longitud > 256) {
            throw new ValidacionException("Introduce una contraseña de 15 a 256 caracteres");
        }
        if (!usuarios.crearPrimeraCuenta(usuario, codificador.encode(contrasena))) {
            throw new ConflictoException("La cuenta de Gerente ya fue creada");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Cuenta de Gerente creada correctamente", null));
    }

    private boolean claveHabilitada() {
        return claveInicial.strip().length() >= 32;
    }

    @GetMapping("/sesion")
    public ApiResponse<Sesion> sesion(Principal usuario) {
        return new ApiResponse<>(true, "Sesión activa", new Sesion(usuario.getName(), "GERENTE"));
    }

    @GetMapping("/csrf")
    public ApiResponse<Token> csrf(CsrfToken csrf) {
        return new ApiResponse<>(true, "Token de seguridad", new Token(csrf.getHeaderName(), csrf.getToken()));
    }

    public record CuentaInicial(String usuario, String contrasena, String claveConfiguracion) {}
    public record Configuracion(boolean cuentaCreada, boolean habilitada) {}
    public record Sesion(String usuario, String rol) {}
    public record Token(String encabezado, String token) {}
}
