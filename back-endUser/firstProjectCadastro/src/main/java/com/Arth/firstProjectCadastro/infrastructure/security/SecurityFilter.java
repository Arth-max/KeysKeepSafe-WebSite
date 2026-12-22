package com.Arth.firstProjectCadastro.infrastructure.security;

import com.Arth.firstProjectCadastro.business.TokenService;
import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.UsuarioRepository;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Objects;

public class SecurityFilter extends OncePerRequestFilter {
    private final TokenService tokenService;
    private final UsuarioRepository repository;
    private static final Logger log = LoggerFactory.getLogger(SecurityFilter.class);

    public SecurityFilter(TokenService tokenService, UsuarioRepository repository) {
        this.tokenService = tokenService;
        this.repository = repository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        if (request.getMethod().equalsIgnoreCase("OPTIONS") || rotaPublica(request)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = recoverToken(request);
        if (token == null) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            DecodedJWT jwt = tokenService.verificarToken(token);
            Integer usuarioId = Integer.valueOf(jwt.getSubject());
            Integer version = jwt.getClaim("version").asInt();

            if (version == null) {
                throw new JWTVerificationException("Claims de verificação ausente");
            }

            User usuario = repository.findById(usuarioId).orElse(null);

            if (usuario == null || !Objects.equals(usuario.getTokenVersion(), version)) {
                SecurityContextHolder.clearContext();
                SecurityConfigurations.escreverErro(response, HttpServletResponse.SC_UNAUTHORIZED,  "Token inválido");
                return;
            }

            var authentication = new UsernamePasswordAuthenticationToken(usuario, null, List.of());
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JWTVerificationException | NumberFormatException e) {
            SecurityContextHolder.clearContext();
            log.warn("Token inválido ou expirado");
            SecurityConfigurations.escreverErro(response, HttpServletResponse.SC_UNAUTHORIZED,  "Token inválido ou expirado");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private boolean rotaPublica(HttpServletRequest request) {
        String rota = request.getServletPath();
        return ("POST".equals(request.getMethod()) &&
                ("/usuario".equals(rota) || "/usuario/login".equals(rota) || "/usuario/recuperar-senha".equals(rota)))
                || ("PUT".equals(request.getMethod()) && "/usuario/atualizar-senha".equals(rota));
    }

    private String recoverToken(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.regionMatches(true, 0, "Bearer ", 0, 7)) { return null; }
        String token = authHeader.substring(7).trim();
        return token.isEmpty() ? null: token;
    }
}
