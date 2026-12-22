package com.Arth.firstProjectCadastro.business;

import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTCreationException;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

@Service
public class TokenService {
    @Value("${api.security.secretKey}")
    private String secretKey;
    private static final Logger log = LoggerFactory.getLogger(TokenService.class);
    private static final String ISSUER = "gerador_senha";
    private static final String TIPO_ACESSO = "acesso";
    private static final String TIPO_COFRE = "cofre";
    private static final long COFRE_SECONDS = 300;

    public String gToken(User usuario) {
        try {
            return JWT.create()
                    .withIssuer(ISSUER)
                    .withSubject(usuario.getId().toString())
                    .withExpiresAt(Instant.now().plus(2, ChronoUnit.HOURS))
                    .withClaim("tipo", TIPO_ACESSO)
                    .withClaim("version", usuario.getTokenVersion())
                    .sign(Algorithm.HMAC256(secretKey));
        } catch (JWTCreationException exception) {
            log.error("Erro no lançamento do token", exception);
            throw new RuntimeException("Não foi possível lançar o token", exception);
        }
    }

    public String gTokenCofre(User usuario) {
        try {
            return JWT.create()
                    .withIssuer(ISSUER)
                    .withSubject(usuario.getId().toString())
                    .withExpiresAt(Instant.now().plusSeconds(COFRE_SECONDS))
                    .withClaim("cofre", TIPO_COFRE)
                    .withClaim("version", usuario.getTokenVersion())
                    .sign(Algorithm.HMAC256(secretKey));
        } catch (JWTCreationException e) {
            log.error("Erro no lançamento do token de cofre", e);
            throw new RuntimeException("Não foi possível lançar o token de cofre", e);
        }
    }

    public DecodedJWT verificarToken(String token) {
        return JWT.require(Algorithm.HMAC256(secretKey))
                .withIssuer(ISSUER)
                .withClaim("tipo", TIPO_ACESSO)
                .withClaimPresence("exp")
                .withClaimPresence("sub")
                .withClaimPresence("version")
                .build()
                .verify(token);
    }

    public void validarCofre(String token, User usuario) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Confirmação de senha necessária");
        }

        DecodedJWT jwt;
        try {
            jwt = JWT.require(Algorithm.HMAC256(secretKey))
                    .withIssuer(ISSUER)
                    .withClaim("cofre", TIPO_COFRE)
                    .withClaimPresence("exp")
                    .withClaimPresence("sub")
                    .withClaimPresence("version")
                    .build()
                    .verify(token);
        } catch (JWTVerificationException e) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Confirmação expirada ou inválida");
        }

        boolean sameUser = usuario.getId().toString().equals(jwt.getSubject());
        boolean sameVersion = Objects.equals(usuario.getTokenVersion(), jwt.getClaim("version").asInt());

        if (!sameUser || !sameVersion) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Confirmação inválida");
        }
    }
}
