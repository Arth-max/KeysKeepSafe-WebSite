package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SenhaDTO(
        @NotBlank(message = "A senha não pode ser vazia")
        @Size(min=8, max=100, message = "A senha deve possuir ao menos 8 caracteres")
        String senha
) {
}
