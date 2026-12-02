package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record AtualizarUsuarioDTO(
        @Size(min = 3, max = 100, message = "Nome muito longo ou muito curto")
        String nome,
        @Size(max = 255, message = "E-mail muito longo")
        @Email
        String email,
        @Size(min= 8, max = 128, message = "Senha muito longa ou muito curta")
        String senha
) {
}
