package com.Arth.firstProjectCadastro.business;

import com.Arth.firstProjectCadastro.infrastructure.DTOs.AtualizarUsuarioDTO;
import com.Arth.firstProjectCadastro.infrastructure.DTOs.SenhasResponseDTO;
import com.Arth.firstProjectCadastro.infrastructure.entitys.SenhasSalvas;
import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.LogsRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.SenhasRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class UsuarioService {
    private static final Logger log = LoggerFactory.getLogger(UsuarioService.class);
    private final UsuarioRepository repository;
    private final EmailService emailService;
    private final SenhasService senhasService;
    private final LogService logService;
    private final ImageService imageService;
    private final SenhasRepository senhasRepository;
    private final LogsRepository logsRepository;
    private final LoginAttemptService loginAttempt;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private final String hashInexistente = encoder.encode("senha-inexistente");

    public void salvarUsuario(String nome, String email, String senha) {
        if (nome == null || nome.trim().length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nome muito curto");
        }
        String emailNormalizado = normalizeEmail(email);
        if (repository.existsByEmail(emailNormalizado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já existente");
        }

        User usuario = User.builder()
                .nome(nome.trim())
                .email(emailNormalizado)
                .senha(hashSenha(senha))
                .build();
        salvarConta(usuario);
        log.info("Cadastro realizado (usuarioId={})", usuario.getId());
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public User login(String email, String senha) {
        String id = normalizeEmail(email);
        User usuario = repository.findByEmailForUpdate(id).orElse(null);
        if (loginAttempt.bloqueado(id)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas. Tente novamente em alguns minutos");
        }

        boolean senhaCorreta = senhaConfere(senha, usuario == null ? hashInexistente : usuario.getSenha());

        if (usuario == null || !senhaCorreta) {
            loginAttempt.failed(id);
            if (usuario != null) {
                logService.register(usuario, "LOGIN_BAD", "Tentativa de login mal-sucedida");
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos");
        }

        limparRecuperacao(usuario);
        loginAttempt.succed(id);
        logService.register(usuario, "LOGIN", "Login bem-sucedido");
        log.info("Login realizado (usuarioId={})", usuario.getId());
        return usuario;
    }

    @Transactional(rollbackFor = IOException.class)
    public void salvarImagem(User principal, MultipartFile file) throws IOException {
        User usuario = usuarioAutenticado(principal);
        String urlAntiga = usuario.getUrlImg();
        String novaImagem = imageService.salvar(file);
        excluirImagemAposTransacao(urlAntiga, novaImagem);
        usuario.setUrlImg(novaImagem);
        logService.register(usuario, "IMAGEM_ADICIONADA", "Uma imagem foi adicionada ao fundo do site do seu perfil");
    }

    @Transactional
    public void deletarImagem(User principal) {
        User usuario = usuarioAutenticado(principal);
        String imgUrl = usuario.getUrlImg();
        usuario.setUrlImg(null);
        excluirImagemAposTransacao(imgUrl, null);
        logService.register(usuario, "IMAGEM_DELETADA", "Uma imagem de fundo da sua conta foi deletada");
    }

    @Transactional
    public void recuperarSenhaEmail(String email) {
        User usuario = repository.findByEmailForUpdate(normalizeEmail(email)).orElse(null);
        if (usuario == null) return;

        if (usuario.getCodExpiracao() != null && usuario.getCodExpiracao().isAfter(LocalDateTime.now())) {
            return;
        }

        String codigo = String.valueOf(100000 + random.nextInt(900000));
        usuario.setCodigoRecuperacao(encoder.encode(codigo));
        usuario.setCodExpiracao(LocalDateTime.now().plusMinutes(10));
        usuario.setTentativasCodigo(0);

        boolean enviado = emailService.enviarEmail(usuario.getEmail(), "Recuperação de senha",
                "Seu código é: " + codigo + "\nDigite este código no site para continuar operação");
        if (!enviado) {
            limparRecuperacao(usuario);
        }
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void atualizarSenha(String email, String cod, String novaSenha) {
        User usuario = repository.findByEmailForUpdate(normalizeEmail(email)).orElseThrow(this::codigoInvalido);

        if (usuario.getCodigoRecuperacao() == null || usuario.getCodExpiracao() == null) {
            throw codigoInvalido();
        }

        if (!LocalDateTime.now().isBefore(usuario.getCodExpiracao())) {
            limparRecuperacao(usuario);
            throw codigoInvalido();
        }

        String codigoEsperado = usuario.getCodigoRecuperacao();
        // Códigos emitidos antes da atualização continuam válidos até expirarem.
        boolean codigoCorreto = codigoEsperado.matches("[0-9]{6}")
                ? MessageDigest.isEqual(codigoEsperado.getBytes(StandardCharsets.UTF_8), cod.getBytes(StandardCharsets.UTF_8))
                : encoder.matches(cod, codigoEsperado);
        if (!codigoCorreto) {
            int tentativas = usuario.getTentativasCodigo() + 1;
            if (tentativas >= 5) {
                // Mantém o prazo para evitar emitir outro código imediatamente.
                usuario.setCodigoRecuperacao(null);
            }
            usuario.setTentativasCodigo(tentativas);
            throw codigoInvalido();
        }

        usuario.setSenha(hashSenha(novaSenha));
        limparRecuperacao(usuario);
        usuario.setTokenVersion(usuario.getTokenVersion() + 1);
        loginAttempt.succed(normalizeEmail(email));
        logService.register(usuario, "SENHA_ATUALIZADA", "Sua senha do site foi atualizada");
        log.info("Senha atualizada (usuarioId={})", usuario.getId());
    }

    @Transactional
    public User confirmSenha(User principal, String senha) {
        User usuario = usuarioAutenticado(principal);
        if (!senhaConfere(senha, usuario.getSenha())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha incorreta");
        }
        return usuario;
    }

    public String gerarSenha(int tamanho, boolean numeros, boolean maiusculas, boolean minusculas, boolean especiais) {
        if (tamanho < 8 || tamanho > 20) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Senha muito grande ou muito pequena");
        }
        List<String> categorias = new ArrayList<>();
        if (numeros) categorias.add("0123456789");
        if (maiusculas) categorias.add("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
        if (minusculas) categorias.add("abcdefghijklmnopqrstuvwxyz");
        if (especiais) categorias.add("!@#$%&*()<>{}/-");
        if (categorias.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indique pelo menos uma categoria");
        }

        String pool = String.join("", categorias);
        List<Character> caracteres = new ArrayList<>(tamanho);
        for (String categoria : categorias) {
            caracteres.add(categoria.charAt(random.nextInt(categoria.length())));
        }
        while (caracteres.size() < tamanho) {
            caracteres.add(pool.charAt(random.nextInt(pool.length())));
        }

        Collections.shuffle(caracteres, random);
        StringBuilder resultado = new StringBuilder(tamanho);
        caracteres.forEach(resultado::append);
        return resultado.toString();
    }

    @Transactional
    public void salvarSenha(User principal, String senha, String descricao) {
        User usuario = usuarioAutenticado(principal);
        if (descricao == null || descricao.isBlank() || senha == null || senha.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe a descrição e a senha");
        }

        String senhaCripto;
        try {
            senhaCripto = senhasService.encrypt(senha);
        } catch (Exception e) {
            throw new IllegalStateException("Erro ao criptografar a senha", e);
        }

        SenhasSalvas senhaSalva = SenhasSalvas.builder()
                .descricao(descricao)
                .senhaCrypto(senhaCripto)
                .dataCriacao(LocalDateTime.now())
                .usuario(usuario)
                .build();

        senhasRepository.save(senhaSalva);
        logService.register(usuario, "SENHA_SALVA", "Nova senha adicionada na conta");
    }

    @Transactional
    public List<SenhasResponseDTO> searchSenhas(User principal) {
        User usuario = usuarioAutenticado(principal);
        return senhasRepository.findByUsuario(usuario).stream()
                .map(senha -> {
                    try {
                        return new SenhasResponseDTO(senha.getId(), senha.getDataCriacao(),
                                senha.getDescricao(), senhasService.decrypt(senha.getSenhaCrypto()));
                    } catch (Exception e) {
                        throw new IllegalStateException("Erro ao descriptografar senhas", e);
                    }
                }).toList();
    }

    @Transactional
    public User atualizarUsuario(User principal, AtualizarUsuarioDTO atualizacao) {
        User usuario = usuarioAutenticado(principal);
        if (atualizacao.nome() == null && atualizacao.email() == null && atualizacao.senha() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe pelo menos um campo para atualização");
        }

        if (atualizacao.email() != null) {
            String novoEmail = normalizeEmail(atualizacao.email());
            if (novoEmail.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido");
            }
            if (!novoEmail.equals(usuario.getEmail())) {
                if (repository.existsByEmail(novoEmail)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "E-mail já existente");
                }
                usuario.setEmail(novoEmail);
            }
        }

        if (atualizacao.nome() != null) {
            String nome = atualizacao.nome().trim();
            if (nome.length() < 3) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nome muito curto");
            }
            usuario.setNome(nome);
        }

        if (atualizacao.senha() != null) {
            usuario.setSenha(hashSenha(atualizacao.senha()));
        }

        limparRecuperacao(usuario);
        usuario.setTokenVersion(usuario.getTokenVersion() + 1);
        salvarConta(usuario);
        logService.register(usuario, "ATUALIZACAO_DE_CONTA", "Alterações feitas nas informações de sua conta");
        return usuario;
    }

    @Transactional
    public void deletarUsuario(User principal) {
        User usuario = usuarioAutenticado(principal);
        senhasRepository.deleteByUsuario(usuario);
        logsRepository.deleteByUsuario(usuario);
        repository.delete(usuario);
        excluirImagemAposTransacao(usuario.getUrlImg(), null);
    }

    @Transactional
    public void deletarSenha(User principal, int id) {
        User usuario = usuarioAutenticado(principal);
        SenhasSalvas senha = senhasRepository.findByIdAndUsuario(id, usuario).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Senha não encontrada"));
        senhasRepository.delete(senha);
        logService.register(usuario, "SENHA_DELETADA", "Uma senha foi deletada de sua conta");
    }

    private User usuarioAutenticado(User principal) {
        User usuario = repository.findByIdForUpdate(principal.getId()).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida"));
        if (!Objects.equals(usuario.getTokenVersion(), principal.getTokenVersion())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão expirada");
        }
        return usuario;
    }

    private void salvarConta(User usuario) {
        try {
            repository.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Não foi possível salvar a conta", e);
        }
    }

    private void excluirImagemAposTransacao(String imagemAntiga, String imagemNova) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) {
                    imageService.apagar(imagemAntiga);
                } else {
                    imageService.apagar(imagemNova);
                }
            }
        });
    }

    private void limparRecuperacao(User usuario) {
        usuario.setCodigoRecuperacao(null);
        usuario.setCodExpiracao(null);
        usuario.setTentativasCodigo(0);
    }

    private ResponseStatusException codigoInvalido() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Código inválido ou expirado");
    }

    private boolean senhaConfere(String senha, String hash) {
        return senha != null && senha.getBytes(StandardCharsets.UTF_8).length <= 72
                && encoder.matches(senha, hash);
    }

    private String hashSenha(String senha) {
        if (senha == null || senha.isBlank() || senha.length() < 8
                || senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha deve ter no mínimo 8 caracteres e no máximo 72 bytes");
        }
        return encoder.encode(senha);
    }

    private String normalizeEmail(String email) {
        if (email == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "E-mail inválido");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
