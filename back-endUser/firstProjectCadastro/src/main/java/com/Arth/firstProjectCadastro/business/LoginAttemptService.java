package com.Arth.firstProjectCadastro.business;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class LoginAttemptService {
    private static final int MAX_FALHAS = 5;
    private static final long JANELA_MS = 15 * 60_000;

    private record Tentativa(int falhas, long primeiraFalha) {}
    private final Map<String, Tentativa> tentativa = new ConcurrentHashMap<>();
    private final AtomicLong proximaLimpeza = new AtomicLong();

    public boolean bloqueado(String id) {
        Tentativa t = tentativa.get(id);
        if (t == null) return false;

        if (System.currentTimeMillis() - t.primeiraFalha() >= JANELA_MS) {
            tentativa.remove(id, t);
            return false;
        }
        return t.falhas() >= MAX_FALHAS;
    }

    public void failed(String id) {
        long now = System.currentTimeMillis();
        tentativa.compute(id, (key, anterior) -> {
            if (anterior == null || now - anterior.primeiraFalha() >= JANELA_MS) {
                return new Tentativa(1, now);
            }
            return new Tentativa(anterior.falhas() + 1, anterior.primeiraFalha());
        });
        long limpeza = proximaLimpeza.get();
        if (now >= limpeza && proximaLimpeza.compareAndSet(limpeza, now + 60_000)) {
            tentativa.entrySet().removeIf(entry -> now - entry.getValue().primeiraFalha() >= JANELA_MS);
        }
    }
    public void succed(String id) { tentativa.remove(id); }
}
