package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SalvarSenhaDTO(
        @NotBlank(message = "A descrição da senha não pode ser vazia")
        @Size(max = 100, message = "Descrição muito longa")
        String descricao,
        @NotBlank(message = "A senha salva não pode ser vazia")
        @Size(max = 1000, message = "A senha deve possuir no máximo 1000 caracteres")
        String senha
) { }
