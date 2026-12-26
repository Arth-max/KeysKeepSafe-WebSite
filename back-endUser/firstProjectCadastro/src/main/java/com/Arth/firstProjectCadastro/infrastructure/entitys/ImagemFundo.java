package com.Arth.firstProjectCadastro.infrastructure.entitys;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "imagem_fundo")
@Getter
@NoArgsConstructor(access = lombok.AccessLevel.PROTECTED)
public class ImagemFundo {
    @Id
    @Column(length = 64)
    private String nome;

    @Lob
    @Column(nullable = false, columnDefinition = "LONGBLOB")
    private byte[] conteudo;

    public ImagemFundo(String nome, byte[] conteudo) {
        this.nome = nome;
        this.conteudo = conteudo;
    }
}
