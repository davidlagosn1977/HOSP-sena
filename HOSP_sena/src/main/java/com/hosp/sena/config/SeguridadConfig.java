package com.hosp.sena.config;

import com.hosp.sena.dao.UsuarioDAO;
import com.hosp.sena.dto.ApiResponse;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfException;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class SeguridadConfig {
    private static final String GERENTE = "GERENTE";
    private static final String LOGIN = "/api/auth/login";

    @Bean
    public static PasswordEncoder codificadorContrasenas() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    public UserDetailsService cuentas(UsuarioDAO dao) {
        return usuario -> {
            try {
                return dao.buscar(usuario)
                        .map(cuenta -> User.withUsername(cuenta.usuario())
                                .password(cuenta.hash()).roles(GERENTE).build())
                        .orElseThrow(() -> new UsernameNotFoundException("Cuenta no encontrada"));
            } catch (SQLException ex) {
                throw new AuthenticationServiceException("No se pudo consultar la cuenta", ex);
            }
        };
    }

    @Bean
    public SecurityFilterChain seguridad(HttpSecurity http, JsonMapper json) throws Exception {
        return http
                .csrf(Customizer.withDefaults())
                .requestCache(cache -> cache.disable())
                .authorizeHttpRequests(reglas -> reglas
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf", "/api/auth/configuracion").permitAll()
                        .requestMatchers(HttpMethod.POST, LOGIN, "/api/auth/configuracion").permitAll()
                        .anyRequest().hasRole(GERENTE))
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint((req, res, ex) ->
                                responder(json, res, 401, "Inicia sesión para continuar"))
                        .accessDeniedHandler((req, res, ex) ->
                                responder(json, res, 403, ex instanceof CsrfException
                                        ? "El token de seguridad es inválido o ha vencido"
                                        : "Acceso denegado")))
                .formLogin(login -> login
                        .loginPage(LOGIN)
                        .loginProcessingUrl(LOGIN)
                        .usernameParameter("usuario")
                        .passwordParameter("contrasena")
                        .successHandler((req, res, auth) ->
                                responder(json, res, 200, "Sesión iniciada"))
                        .failureHandler((req, res, ex) -> {
                            if (ex instanceof AuthenticationServiceException) {
                                responder(json, res, 503, "El servicio de autenticación no está disponible");
                            } else {
                                responder(json, res, 401, "Usuario o contraseña incorrectos");
                            }
                        }))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((req, res, auth) ->
                                responder(json, res, 200, "Sesión cerrada")))
                .build();
    }

    private static void responder(JsonMapper json, HttpServletResponse respuesta, int estado, String mensaje)
            throws IOException {
        respuesta.setStatus(estado);
        respuesta.setContentType(MediaType.APPLICATION_JSON_VALUE);
        respuesta.setCharacterEncoding(StandardCharsets.UTF_8.name());
        json.writeValue(respuesta.getWriter(), new ApiResponse<Void>(estado == 200, mensaje, null));
    }
}
