package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CadastroDTO(
        @Size(min = 3, max = 100, message = "Nome muito longo ou muito curto")
        @NotBlank(message = "O nome não pode ser nulo")
        String nome,
        @Size(max = 255, message = "E-mail muito longo")
        @Email
        @NotBlank
        String email,
        @Size(min = 8, max = 128, message = "Senha muito longa ou muito curta")
        @NotBlank
        String senha
) {
}