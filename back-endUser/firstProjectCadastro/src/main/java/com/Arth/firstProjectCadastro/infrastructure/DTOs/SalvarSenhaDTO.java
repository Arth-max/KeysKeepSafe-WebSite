package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record SalvarSenhaDTO(
        @NotEmpty(message = "A descrição da senha não pode ser vazia")
        @Size(max = 100, message = "Descrição muito longa")
        String descricao,
        @NotEmpty(message = "A senha salva não pode ser vazia")
        @Size(min = 8, max = 1000, message = "A senha deve possuir entre 8 a 20 caracteres")
        String senha
) { }
