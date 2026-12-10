package com.Arth.firstProjectCadastro.controllers;

import com.Arth.firstProjectCadastro.business.ImageService;
import com.Arth.firstProjectCadastro.business.TokenService;
import com.Arth.firstProjectCadastro.business.UsuarioService;
import com.Arth.firstProjectCadastro.infrastructure.DTOs.*;
import com.Arth.firstProjectCadastro.infrastructure.entitys.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/usuario")
@RequiredArgsConstructor
public class UsuarioController {
    private final UsuarioService usuarioService;
    private final TokenService tokenService;
    private final ImageService imageService;

    @PostMapping
    public ResponseEntity<Void> salvarUsuario(@RequestBody @Valid CadastroDTO usuario) {
        usuarioService.salvarUsuario(usuario.nome(), usuario.email(), usuario.senha());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/login")
    public ResponseEntity<UsuarioResponseDTO> login(@RequestBody @Valid LoginDTO login) {
        User usuario = usuarioService.login(login.email(), login.senha());
        String token = tokenService.gToken(usuario);
        return ResponseEntity.ok(new UsuarioResponseDTO(usuario, token));
    }

    @GetMapping
    public ResponseEntity<UsuarioResponseDTO> buscarUser(Authentication authentication) {
        User usuario = (User) authentication.getPrincipal();
        return ResponseEntity.ok(new UsuarioResponseDTO(usuario, null));
    }

    @PostMapping(value = "/imagem", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> salvarImagem(@AuthenticationPrincipal User usuario,
                                             @RequestParam("file") MultipartFile file) throws IOException {
        usuarioService.salvarImagem(usuario.getEmail(), file);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/imagem")
    public ResponseEntity<Resource> verImagem(@AuthenticationPrincipal User usuario) {
        String nome = usuario.getUrlImg();

        if (nome == null) return ResponseEntity.notFound().build();

        Resource r = imageService.carregar(nome);
        MediaType tipo = nome.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok().contentType(tipo)
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.VARY, "Authorization")
                .body(r);
    }

    @PostMapping("/recuperar-senha")
    public ResponseEntity<Map<String, String>> recuperarSenhaEmail(@RequestParam String email) {
        usuarioService.recuperarSenhaEmail(email);
        return ResponseEntity.ok(Map.of("mensagem", "Se o e-mail estiver cadastrado, você receberá novas instruções"));
    }

    @PutMapping("/atualizar-senha")
    public ResponseEntity<Void> atualizarSenha(@RequestBody @Valid AtualizarSenhaDTO novaSenha) {
        usuarioService.atualizarSenha(novaSenha.email(), novaSenha.codigo(), novaSenha.novaSenha());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/confirmar-senha")
    public ResponseEntity<CofreDTO> confirmSenha(@AuthenticationPrincipal User usuario, @RequestBody @Valid SenhaDTO Csenha) {
        usuarioService.confirmSenha(usuario.getEmail(), Csenha.senha());
        return ResponseEntity.ok(new CofreDTO(tokenService.gTokenCofre(usuario), 300));
    }

    @PostMapping("/gerar-senha")
    public ResponseEntity<String> gerarSenha(@RequestBody @Valid GerarSenhaDTO senhaGerada) {
        String senha = usuarioService.gerarSenha(senhaGerada.tamanho(), senhaGerada.numeros(), senhaGerada.maiusculas(),
                senhaGerada.minusculas(), senhaGerada.especiais());
        return ResponseEntity.ok(senha);
    }

    @GetMapping("/buscar-senhas")
    public ResponseEntity<List<SenhasResponseDTO>> searchSenhas(@AuthenticationPrincipal User usuario,
                                                                @RequestHeader(value = "X-Cofre-Token", required = false) String cofre) {
        tokenService.validarCofre(cofre, usuario);
        return ResponseEntity.ok(usuarioService.searchSenhas(usuario.getEmail()));
    }

    @PostMapping("/salvar-senha")
    public ResponseEntity<Void> salvarSenha(@AuthenticationPrincipal User usuario,
                                            @RequestHeader(value = "X-Cofre-Token", required = false) String cofre,
                                            @RequestBody @Valid SalvarSenhaDTO S) {
        tokenService.validarCofre(cofre, usuario);
        usuarioService.salvarSenha(usuario.getEmail(), S.senha(), S.descricao());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> deletarUsuarioPorEmail(@AuthenticationPrincipal User usuario,
                                                       @RequestHeader(value = "X-Cofre-Token", required = false) String cofre) {
        tokenService.validarCofre(cofre, usuario);
        usuarioService.deletarUsuarioPorEmail(usuario.getEmail());
        imageService.apagar(usuario.getUrlImg());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/imagem")
    public ResponseEntity<Void> deletarImagem(Authentication authentication) {
        User usuario = (User) authentication.getPrincipal();
        usuarioService.deletarImagem(usuario.getEmail());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/deletar-senha")
    public ResponseEntity<Void> deletarSenha(@AuthenticationPrincipal User usuario,
                                             @RequestHeader(value = "X-Cofre-Token", required = false) String cofre,
                                             @RequestParam int id) {
        tokenService.validarCofre(cofre, usuario);
        usuarioService.deletarSenha(usuario.getEmail(), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping
    public ResponseEntity<UsuarioResponseDTO> atualizarUsuario(@AuthenticationPrincipal User usuarioLogado,
                                                               @RequestHeader(value = "X-Cofre-Token", required = false) String cofre,
                                                               @RequestBody @Valid AtualizarUsuarioDTO usuario) {
        tokenService.validarCofre(cofre, usuarioLogado);
        usuarioService.atualizarUsuario(usuarioLogado.getEmail(), usuario);

        User usuarioAtualizado = usuarioService.buscarPorEmail(usuario.email() != null ? usuario.email() : usuarioLogado.getEmail());
        String newToken = tokenService.gToken(usuarioAtualizado);
        return ResponseEntity.ok(new UsuarioResponseDTO(usuarioAtualizado, newToken));
    }
}