package com.Arth.firstProjectCadastro.business;

import com.Arth.firstProjectCadastro.infrastructure.DTOs.AtualizarUsuarioDTO;
import com.Arth.firstProjectCadastro.infrastructure.DTOs.SenhasResponseDTO;
import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import com.Arth.firstProjectCadastro.infrastructure.entitys.SenhasSalvas;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.LogsRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.SenhasRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.UsuarioRepository;
import jakarta.transaction.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UsuarioService {
    private final UsuarioRepository repository;
    private final EmailService EmailService;
    private final SenhasService SenhasService;
    private final LogService logService;
    private final ImageService imageService;
    private final SenhasRepository senhasRepository;
    private final LogsRepository logsRepository;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private static final Logger log = LoggerFactory.getLogger(UsuarioService.class);
    private final LoginAttemptService loginAttempt;

    public UsuarioService(UsuarioRepository repository, EmailService EmailService,
                          SenhasRepository senhasRepository, LogsRepository logsRepository, SenhasService SenhasService,
                          LogService logService, ImageService imageService, LoginAttemptService loginAttempt) {
        this.EmailService = EmailService;
        this.repository = repository;
        this.senhasRepository = senhasRepository;
        this.logsRepository = logsRepository;
        this.SenhasService = SenhasService;
        this.logService = logService;
        this.imageService = imageService;
        this.loginAttempt = loginAttempt;
    }

    public void salvarUsuario(String nome, String email, String senha) {
        User usuario = new User();

        usuario.setNome(nome);
        usuario.setEmail(normalizeEmail(email));

        String senhaHash = encoder.encode(senha);
        usuario.setSenha(senhaHash);
        log.info("Cadastro realizado");
        repository.save(usuario);
    }

    @Transactional
    public User login(String email, String senha) {
        log.debug("Tentativa de login");
        String id = email.trim().toLowerCase(Locale.ROOT);

        if (loginAttempt.bloqueado(id)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas. Tente novamente em alguns minutos");
        }

        User usuario = repository.findByEmail(normalizeEmail(email.trim())).orElse(null);
        if (usuario == null || !encoder.matches(senha, usuario.getSenha())) {
            loginAttempt.failed(id);
            if (usuario != null) {
                logService.register(usuario, "LOGIN_BAD", "Tentativa de login mal-sucedida");
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos");
        }

        if (usuario.getCodigoRecuperacao() != null || usuario.getCodExpiracao() != null) {
            usuario.setCodigoRecuperacao(null);
            usuario.setCodExpiracao(null);
            repository.save(usuario);
        }

        loginAttempt.succed(id);
        log.info("Login realizado (usuarioId={})", usuario.getId());
        logService.register(usuario, "LOGIN", "Login bem-sucedido");
        usuario.setTentativasCodigo(0);
        return usuario;
    }

    @Transactional
    public void salvarImagem(String email, MultipartFile file) throws IOException {
        User usuario = repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado")
        );

        String urlAntiga = usuario.getUrlImg();
        usuario.setUrlImg(imageService.salvar(file));
        repository.save(usuario);

        imageService.apagar(urlAntiga);
        logService.register(usuario, "IMAGEM_ADICIONADA", "Uma imagem foi adicionada ao fundo do site do seu perfil");
    }

    @Transactional
    public void deletarImagem(String email) {
        User usuario = repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado")
        );

        String imgUrl = usuario.getUrlImg();
        usuario.setUrlImg(null);
        repository.save(usuario);
        imageService.apagar(imgUrl);

        log.info("Imagem deletada (usuarioId={})", usuario.getId());
        logService.register(usuario, "IMAGEM_DELETADA",
                "Uma imagem de fundo da sua conta foi deletada");
    }

    public void recuperarSenhaEmail(String email) {
        log.debug("Enviando email");
        User usuario = repository.findByEmail(normalizeEmail(email)).orElse(null);

        if (usuario == null) return;

        if (usuario.getCodExpiracao() != null && usuario.getCodExpiracao().isAfter(LocalDateTime.now())) {
            return;
        }

        int codigo = 100000 + random.nextInt(900000);
        String cod = String.valueOf(codigo);
        usuario.setCodigoRecuperacao(cod);
        usuario.setCodExpiracao(LocalDateTime.now().plusMinutes(10));
        usuario.setTentativasCodigo(0);
        repository.saveAndFlush(usuario);
        EmailService.enviarEmail(usuario.getEmail(), "Recuperação de senha", "Seu código é: " + usuario.getCodigoRecuperacao() + "\nDigite este código no site para continuar operação");
        log.info("Email enviado (usuarioId={})", usuario.getId());
    }

    public void atualizarSenha(String email, String cod, String novaSenha) {
        log.debug("Atualizando senha");
        User usuarioEntity = repository.findByEmail(normalizeEmail(email)).orElseThrow(() -> {
            log.warn("Erro ao atualizar senha: Usuário não encontrado");
            return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuario não encontrado");
        });

        String codigoEsperado = usuarioEntity.getCodigoRecuperacao();

        if (usuarioEntity.getCodigoRecuperacao() == null || usuarioEntity.getCodExpiracao() == null) {
            log.warn("Erro ao atualizar a senha: Código inexistente");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código inexistente, por favor digite o código");
        }

        if (!LocalDateTime.now().isBefore(usuarioEntity.getCodExpiracao())) {
            usuarioEntity.setCodigoRecuperacao(null);
            usuarioEntity.setCodExpiracao(null);
            repository.saveAndFlush(usuarioEntity);

            log.warn("Código expirado (usuarioId={})", usuarioEntity.getId());
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código expirado");
        }

        if (!MessageDigest.isEqual(codigoEsperado.getBytes(StandardCharsets.UTF_8), cod.getBytes(StandardCharsets.UTF_8))) {
            int t = usuarioEntity.getTentativasCodigo() + 1;

            if (t >= 5) {
                usuarioEntity.setCodigoRecuperacao(null);
                usuarioEntity.setCodExpiracao(null);
                t = 0;
            }
            usuarioEntity.setTentativasCodigo(t);
            repository.saveAndFlush(usuarioEntity);
            log.warn("Código inválido (usuarioId={})", usuarioEntity.getId());
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código inválido");
        }

        if (novaSenha == null || novaSenha.isBlank()) {
            log.warn("Erro ao atualizar senha: campo vazio");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha não pode ser vazia");
        }

        usuarioEntity.setSenha(encoder.encode(novaSenha));
        usuarioEntity.setCodigoRecuperacao(null);
        usuarioEntity.setCodExpiracao(null);
        usuarioEntity.setTokenVersion(usuarioEntity.getTokenVersion() + 1);
        usuarioEntity.setTentativasCodigo(0);
        repository.save(usuarioEntity);
        log.info("Senha atualizada (usuarioId={})", usuarioEntity.getId());
        logService.register(usuarioEntity, "SENHA_ATUALIZADA", "Sua senha do site foi atualizada");
    }

    public void confirmSenha(String email, String senha) {
        User usuario = repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario não encontrado")
        );
        if (!encoder.matches(senha, usuario.getSenha())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha incorreta");
        }
    }

    public String gerarSenha(int tamanho, Boolean numeros, Boolean Maiusculas, Boolean Minusculas, Boolean Especiais) {
        StringBuilder pool = new StringBuilder();
        StringBuilder senhaCriada = new StringBuilder();

        if (tamanho < 8 || tamanho > 20) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha muito grande ou muito pequena");
        }

        if (!numeros && !Maiusculas && !Minusculas && !Especiais) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indique pelo menos uma categoria");
        }

        String numerosCharacters = "0123456789";
        String maiusculasCharacters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        String minusculasCharacters = "abcdefghijklmnopqrstuvwxyz";
        String especiaisCharacters = "!@#$%&*()<>{}/-";
        int obrigatorios = 0;

        if (Boolean.TRUE.equals(numeros)) {
            pool.append(numerosCharacters);
            senhaCriada.append(numerosCharacters.charAt(random.nextInt(numerosCharacters.length())));
            obrigatorios++;
        }
        if (Boolean.TRUE.equals(Maiusculas)) {
            pool.append(maiusculasCharacters);
            senhaCriada.append(maiusculasCharacters.charAt(random.nextInt(maiusculasCharacters.length())));
            obrigatorios++;
        }
        if (Boolean.TRUE.equals(Minusculas)) {
            pool.append(minusculasCharacters);
            senhaCriada.append(minusculasCharacters.charAt(random.nextInt(minusculasCharacters.length())));
            obrigatorios++;
        }
        if (Boolean.TRUE.equals(Especiais)) {
            pool.append(especiaisCharacters);
            senhaCriada.append(especiaisCharacters.charAt(random.nextInt(especiaisCharacters.length())));
            obrigatorios++;
        }

        if (pool.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecione um tipo de caracterer");

        for (int i = obrigatorios; i < tamanho; i++) {
            senhaCriada.append(pool.charAt(random.nextInt(pool.length())));
        }
        List<Character> Caracteres = new ArrayList<>();
        for (int j = 0; j < senhaCriada.length(); j++) {
            Caracteres.add(senhaCriada.charAt(j));
        }
        Collections.shuffle(Caracteres, random);
        StringBuilder result = new StringBuilder();

        for (char c: Caracteres) {
            result.append(c);
        }

        return result.toString();
    }

    public void salvarSenha(String email, String Ssenha, String descricao) {
        log.debug("Salvando senha");
        User usuarioEntity = repository.findByEmail(email).orElseThrow(() -> {
            log.warn("Erro ao salvar senha: Usuário não encontrado");
            return new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario não encontrado");
        });

        if (descricao == null || descricao.isBlank()) {
            log.warn("Falta de descrição");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Coloque uma descricao para salvar a senha");
        }

        if (Ssenha == null || Ssenha.isBlank()) {
            log.warn("Sem senha");
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Se quiser salvar uma senha, coloque uma senha");
        }

        String senhaCripto;
        try {
            senhaCripto = SenhasService.encrypt(Ssenha);
        } catch (Exception e) {
            log.error("Erro ao criptografar senha (usuarioId={})", usuarioEntity.getId(), e);
            throw new RuntimeException("Erro ao criptografar a senha");
        }

        SenhasSalvas salvarSenha = SenhasSalvas.builder()
                .descricao(descricao).senhaCrypto(senhaCripto)
                .dataCriacao(LocalDateTime.now()).usuario(usuarioEntity)
                .build();

        senhasRepository.save(salvarSenha);
        log.info("Senha salva (usuarioId={})", usuarioEntity.getId());
        logService.register(usuarioEntity,
                "SENHA_SALVA", "Nova senha adicionada na conta");
    }

    public List<SenhasResponseDTO> searchSenhas(String email) {
        User usuario = repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuário não encontrado")
        );

        return senhasRepository.findByUsuario(usuario).stream()
                .map(s -> {
                    try {
                        return new SenhasResponseDTO(
                                s.getId(), s.getDataCriacao(),
                                s.getDescricao(), SenhasService.decrypt(s.getSenhaCrypto())
                        );
                    } catch (Exception e) {
                        log.error("Error ao descriptografar senhas (usuarioId={})", usuario.getId());
                        throw new RuntimeException("Erro ao descriptografar senhas");
                    }
                }).toList();
    }

    public void atualizarUsuario(String email, AtualizarUsuarioDTO usuarioUpdate) {
        log.debug("Atualizando usuário");
        String novoEmail = usuarioUpdate.email() == null ? null : normalizeEmail(usuarioUpdate.email());

        User usuarioEntity = repository.findByEmail(normalizeEmail(email)).orElseThrow(() -> {
            log.warn("Erro ao atualizar usuário: Usuário não encontrado");
            return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuario não encontrado");
        });

        if (novoEmail != null && !novoEmail.isBlank() && !novoEmail.equals(usuarioEntity.getEmail())) {
            if (repository.existsByEmail(novoEmail)) throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já existente");
            usuarioEntity.setEmail(novoEmail);
        }

        if (usuarioUpdate.nome() == null && usuarioUpdate.email() == null && usuarioUpdate.senha() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe pelo menos um campo para atualização");
        }

        if (usuarioUpdate.nome() != null && !usuarioUpdate.nome().isBlank()) { usuarioEntity.setNome(usuarioUpdate.nome()); }
        if (usuarioUpdate.senha() != null && !usuarioUpdate.senha().isBlank()) { usuarioEntity.setSenha(encoder.encode(usuarioUpdate.senha())); }
        usuarioEntity.setTokenVersion(usuarioEntity.getTokenVersion() + 1);
        repository.saveAndFlush(usuarioEntity);
        log.info("Usuário atualizado (usuarioId={})", usuarioEntity.getId());
        logService.register(usuarioEntity,
                "ATUALIZACAO_DE_CONTA", "Alterações feitas nas informações de sua conta");
    }

    @Transactional
    public void deletarUsuarioPorEmail(String email) {
        User usuario = repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuário não encontrado")
        );
        log.info("Usuário deletado");
        senhasRepository.deleteByUsuario(usuario);
        logsRepository.deleteByUsuario(usuario);
        repository.delete(usuario);
    }

    public void deletarSenha(String email, int id) {
        User usuarioEntity = repository.findByEmail(normalizeEmail(email)).orElseThrow(() -> {
            log.warn("Erro ao deletar senha: Usuário não encontrado");
            return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Usuario não encontrado");
        });

        SenhasService.deletarSenha(email, id);
        log.info("Senha deletada (usuarioId={})", usuarioEntity.getId());
        logService.register(usuarioEntity, "SENHA_DELETADA", "Uma senha foi deletada de sua conta");
    }

    public User buscarPorEmail(String email) {
        return repository.findByEmail(normalizeEmail(email)).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.BAD_REQUEST,"Usuário não encontrado")
        );
    }

    private String normalizeEmail(String email) {
        if (email == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}