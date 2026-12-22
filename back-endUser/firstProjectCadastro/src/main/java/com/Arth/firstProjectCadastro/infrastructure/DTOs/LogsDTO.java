package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import com.Arth.firstProjectCadastro.infrastructure.entitys.Log;

import java.time.Instant;

public record LogsDTO(Long id, String acao, String descricao, Instant horario) {
    public LogsDTO(Log log) {
        this(log.getId(), log.getAcao(), log.getDescricao(), log.getHorario());
    }
}