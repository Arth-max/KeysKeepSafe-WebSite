package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AtualizarSenhaDTO(
        @NotBlank(message = "O E-mail não pode ser nulo")
        @Size(max = 255, message = "E-mail muito longo")
        @Email
        String email,
        @NotBlank
        @Pattern(regexp = "\\d{6}")
        String codigo,
        @NotBlank
        @Size(min = 8, max = 128)
        String novaSenha
) {
}