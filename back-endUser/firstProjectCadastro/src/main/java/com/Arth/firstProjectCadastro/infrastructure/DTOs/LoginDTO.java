package com.Arth.firstProjectCadastro.infrastructure.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginDTO(
        @NotBlank(message = "O E-mail não pode ser vazio")
        @Email(message = "E-mail inválido")
        @Size(max = 254, message = "E-mail muito longo")
        String email,
        @NotBlank(message = "A senha de login não pode ser vazia")
        @Size(min = 8, max = 100, message = "Senha muito longa ou com menos de 8 caracteres")
        String senha
) { }
