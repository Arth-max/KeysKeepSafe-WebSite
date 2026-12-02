package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record GerarSenhaDTO(
        @Min(value = 8, message = "O tamanho mínimo é 8 caracteres")
        @Max(value = 20, message = "O tamanho máximo da senha é 20 caracteres")
        int tamanho,
        @NotNull
        Boolean numeros,
        @NotNull
        Boolean maiusculas,
        @NotNull
        Boolean minusculas,
        @NotNull
        Boolean especiais
) { }