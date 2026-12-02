package com.Arth.firstProjectCadastro.infrastructure.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.CorsFilter;

@Configuration
public class SecurityConfigurations {

    private final SecurityFilter securityFilter;

    public SecurityConfigurations(SecurityFilter securityFilter) {
        this.securityFilter = securityFilter;
    }
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) {
        return httpSecurity
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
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
                        .requestMatchers(
                                HttpMethod.GET, "/usuario/logs"
                        ).permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(securityFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(new LimitFilter(), CorsFilter.class)
                .build();
    }
}