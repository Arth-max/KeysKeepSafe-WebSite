package com.Arth.firstProjectCadastro.infrastructure.security;

import com.Arth.firstProjectCadastro.business.TokenService;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.UsuarioRepository;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.io.IOException;

@Configuration
public class SecurityConfigurations {

    private final SecurityFilter securityFilter;

    public SecurityConfigurations(TokenService tokenService, UsuarioRepository repository) {
        this.securityFilter = new SecurityFilter(tokenService, repository);
    }
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) throws Exception {
        return httpSecurity
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) ->
                                escreverErro(response, HttpServletResponse.SC_UNAUTHORIZED, "Autenticação necessária"))
                        .accessDeniedHandler((request, response, exception) ->
                                escreverErro(response, HttpServletResponse.SC_FORBIDDEN, "Acesso negado")))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(
                                HttpMethod.POST, "/usuario"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.POST, "/usuario/login"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.POST, "/usuario/recuperar-senha"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.PUT, "/usuario/atualizar-senha"
                        ).permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(new LimitFilter(), SecurityFilter.class)
                .build();
    }

    static void escreverErro(HttpServletResponse response, int status, String mensagem) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"erro\":\"" + mensagem + "\"}");
    }
}
