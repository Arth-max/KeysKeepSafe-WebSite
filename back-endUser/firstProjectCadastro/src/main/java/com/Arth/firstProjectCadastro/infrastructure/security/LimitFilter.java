package com.Arth.firstProjectCadastro.infrastructure.security;

import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

public class LimitFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(LimitFilter.class);
    private record Rule (String nome, int max, long janelaMs, boolean porUsuario) {}
    private record Window(long inicio, long duracao, int contagem) {}

    private static final Rule geral = new Rule("geral", 100, 60_000, true);

    private static final Map<String, Rule> REGRAS = Map.ofEntries(
            Map.entry("POST /usuario/login",              new Rule("login", 5, 60_000, false)),
            Map.entry("POST /usuario",                    new Rule("cadastro", 5, 3_600_000, false)),
            Map.entry("POST /usuario/recuperar-senha",    new Rule("recuperar", 3, 600_000, false)),
            Map.entry("PUT /usuario/atualizar-senha",     new Rule("atualizar", 5, 600_000, false)),

            Map.entry("POST /usuario/imagem",             new Rule("imagem", 10, 600_000, true)),
            Map.entry("POST /usuario/confirmar-senha",    new Rule("confirmar", 5, 300_000, true)),
            Map.entry("GET /usuario/buscar-senhas",       new Rule("buscar", 15, 300_000, true)),
            Map.entry("POST /usuario/salvar-senha",       new Rule("salvar", 30, 600_000, true)),
            Map.entry("DELETE /usuario/deletar-senha",    new Rule("deletar", 30, 600_000, true)),
            Map.entry("PUT /usuario",                     new Rule("perfil", 10, 300_000, true)),
            Map.entry("DELETE /usuario",                  new Rule("excluir", 3, 3_600_000, true))
    );

    private final Map<String, Window> windows = new ConcurrentHashMap<>();
    private final AtomicLong proximaLimpeza = new AtomicLong();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if ("OPTIONS".equals(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        Rule regra = REGRAS.getOrDefault(request.getMethod() + " " + request.getServletPath(), geral);
        Integer usuarioID = usuarioAutenticadoId();
        String owner = (regra.porUsuario() && usuarioID != null) ? "u: " + usuarioID : "ip: " + request.getRemoteAddr();
        String chave = owner + "|" + regra.nome();
        long now = System.currentTimeMillis();

        Window j = windows.compute(chave, (k, atual) -> {
            if (atual == null || now - atual.inicio >= atual.duracao) {
                return new Window(now, regra.janelaMs(), 1);
            }
            return new Window(atual.inicio(), atual.duracao(), Math.min(atual.contagem() + 1, regra.max() + 1));
        });

        cleanExpiradas(now);

        if (j.contagem > regra.max()) {
            long restanteSeg = Math.max(1, (j.inicio + j.duracao - now + 999)/1000);
            log.warn("Limite excedido (regra={}, dono={})", regra.nome(), owner);

            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(restanteSeg));
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"erro\":\"Muitas requisições. Tente novamente em " + restanteSeg + " segundos.\"}"
            );
            return;
        }
        filterChain.doFilter(request, response);
     }

     private Integer usuarioAutenticadoId() {
         Authentication auth = SecurityContextHolder.getContext().getAuthentication();
         if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof User usuario) {
            return usuario.getId();
         }
         return null;
     }

     private void cleanExpiradas(long now) {
        long limpeza = proximaLimpeza.get();
        if (now >= limpeza && proximaLimpeza.compareAndSet(limpeza, now + 60_000)) {
            windows.entrySet().removeIf(e -> now - e.getValue().inicio >= e.getValue().duracao);
        }
     }
}
