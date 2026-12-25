package com.Arth.firstProjectCadastro.infrastructure.repositorys;

import com.Arth.firstProjectCadastro.infrastructure.entitys.ImagemFundo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ImagemFundoRepository extends JpaRepository<ImagemFundo, String> {
    @Modifying
    @Query("delete from ImagemFundo imagem where imagem.nome = :nome")
    int apagarPorNome(@Param("nome") String nome);
}
