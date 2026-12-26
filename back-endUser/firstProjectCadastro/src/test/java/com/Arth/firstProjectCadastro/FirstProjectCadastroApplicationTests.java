package com.Arth.firstProjectCadastro;

import com.Arth.firstProjectCadastro.business.EmailService;
import com.Arth.firstProjectCadastro.business.ImageService;
import com.Arth.firstProjectCadastro.business.LogService;
import com.Arth.firstProjectCadastro.business.TokenService;
import com.Arth.firstProjectCadastro.business.UsuarioService;
import com.Arth.firstProjectCadastro.infrastructure.DTOs.AtualizarUsuarioDTO;
import com.Arth.firstProjectCadastro.infrastructure.entitys.User;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.ImagemFundoRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.SenhasRepository;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:keyskeep-test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.open-in-view=false",
        "spring.mail.host=localhost",
        "spring.mail.username=test@example.com",
        "spring.mail.password=test",
        "api.security.secretKey=local-test-secret-only-not-for-production",
        "app.fixed_Key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
        "app.upload.dir=target/test-uploads",
        "logging.file.name=target/test-app.log"
})
class FirstProjectCadastroApplicationTests {
    private static final String SENHA = "Senha@123";
    private static final String NOVA_SENHA = "Outra@123";

    @Autowired private UsuarioService usuarios;
    @Autowired private UsuarioRepository repository;
    @Autowired private SenhasRepository senhas;
    @Autowired private LogService logs;
    @Autowired private TokenService tokens;
    @Autowired private ImageService images;
    @Autowired private ImagemFundoRepository imagens;
    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private WebApplicationContext context;
    @MockitoBean private EmailService emails;

    private MockMvc mvc;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void loginPublicoAceitaSessaoExpiradaERegistraFalhas() throws Exception {
        String email = "login@example.com";
        usuarios.salvarUsuario("Teste", email, SENHA);

        assertThatThrownBy(() -> usuarios.login(email, "Incorreta@1"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED));
        User usuario = repository.findByEmail(email).orElseThrow();
        assertThat(logs.buscarLogs(usuario.getId())).anyMatch(log -> "LOGIN_BAD".equals(log.getAcao()));

        mvc.perform(post("/usuario/login").servletPath("/usuario/login")
                        .header("Authorization", "Bearer expirado")
                        .contentType("application/json")
                        .content("{\"email\":\"login@example.com\",\"senha\":\"Senha@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString());

        mvc.perform(get("/usuario").servletPath("/usuario"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.erro").isString());
    }

    @Test
    void cofreEContaSaoVinculadosAoIdDoUsuario() throws Exception {
        User primeiro = criarUsuario("primeiro@example.com");
        User segundo = criarUsuario("segundo@example.com");
        String token = tokens.gToken(primeiro);
        String cofre = tokens.gTokenCofre(primeiro);

        usuarios.salvarSenha(primeiro, "senha-secreta", "Teste");
        var senha = usuarios.searchSenhas(primeiro).getFirst();
        assertThat(senha.senha()).isEqualTo("senha-secreta");
        assertThat(senhas.findById(senha.id()).orElseThrow().getSenhaCrypto()).doesNotContain("senha-secreta");
        assertThat(usuarios.searchSenhas(segundo)).isEmpty();

        assertThatThrownBy(() -> usuarios.deletarSenha(segundo, senha.id()))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        assertThatThrownBy(() -> tokens.validarCofre(cofre, segundo))
                .isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> tokens.validarCofre(token, primeiro))
                .isInstanceOf(ResponseStatusException.class);

        mvc.perform(get("/usuario").servletPath("/usuario").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mvc.perform(get("/usuario").servletPath("/usuario").header("Authorization", "Bearer " + cofre))
                .andExpect(status().isUnauthorized());

        usuarios.deletarUsuario(primeiro);
        User novaConta = criarUsuario("primeiro@example.com");
        assertThat(novaConta.getId()).isNotEqualTo(primeiro.getId());
        mvc.perform(get("/usuario").servletPath("/usuario").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void recuperacaoArmazenaHashEConsomeCodigoUmaUnicaVez() {
        String email = "recuperacao@example.com";
        User usuario = criarUsuario(email);
        String codigo = emitirCodigo(email);
        assertThat(repository.findByEmail(email).orElseThrow().getCodigoRecuperacao()).isNotEqualTo(codigo);

        usuarios.atualizarSenha(email, codigo, NOVA_SENHA);
        assertThatThrownBy(() -> usuarios.atualizarSenha(email, codigo, SENHA))
                .isInstanceOf(ResponseStatusException.class);
        assertThat(usuarios.login(email, NOVA_SENHA).getTokenVersion()).isEqualTo(usuario.getTokenVersion() + 1);
    }

    @Test
    void tentativasDeRecuperacaoPersistemMesmoQuandoSaoRejeitadas() {
        String email = "tentativas@example.com";
        criarUsuario(email);
        String codigo = emitirCodigo(email);
        String codigoIncorreto = codigo.equals("000000") ? "111111" : "000000";

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> usuarios.atualizarSenha(email, codigoIncorreto, NOVA_SENHA))
                    .isInstanceOf(ResponseStatusException.class);
        }
        User usuario = repository.findByEmail(email).orElseThrow();
        assertThat(usuario.getTentativasCodigo()).isEqualTo(5);
        assertThat(usuario.getCodigoRecuperacao()).isNull();
        assertThatThrownBy(() -> usuarios.atualizarSenha(email, codigo, NOVA_SENHA))
                .isInstanceOf(ResponseStatusException.class);

        usuarios.recuperarSenhaEmail(email);
        assertThat(repository.findByEmail(email).orElseThrow().getCodigoRecuperacao()).isNull();
    }

    @Test
    void erroNoEnvioPermiteSolicitarNovoCodigo() {
        String email = "falha-email@example.com";
        criarUsuario(email);
        when(emails.enviarEmail(eq(email), anyString(), anyString())).thenReturn(false);
        usuarios.recuperarSenhaEmail(email);
        assertThat(repository.findByEmail(email).orElseThrow().getCodExpiracao()).isNull();
        assertThat(emitirCodigo(email)).hasSize(6);
    }

    @Test
    void atualizacaoDePerfilInvalidaSessoesAntigas() throws Exception {
        User usuario = criarUsuario("perfil@example.com");
        String tokenAntigo = tokens.gToken(usuario);
        String cofreAntigo = tokens.gTokenCofre(usuario);

        User atualizado = usuarios.atualizarUsuario(usuario, new AtualizarUsuarioDTO("Novo Nome", null, null));

        assertThatThrownBy(() -> usuarios.searchSenhas(usuario)).isInstanceOf(ResponseStatusException.class);
        assertThatThrownBy(() -> tokens.validarCofre(cofreAntigo, atualizado)).isInstanceOf(ResponseStatusException.class);
        mvc.perform(get("/usuario").servletPath("/usuario").header("Authorization", "Bearer " + tokenAntigo))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/usuario").servletPath("/usuario").header("Authorization", "Bearer " + tokens.gToken(atualizado)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Novo Nome"));
    }

    @Test
    void imagemSalvaPodeSerCarregadaComUmaNovaSessao() throws Exception {
        String email = "imagem-login@example.com";
        User usuario = criarUsuario(email);
        String token = tokens.gToken(usuario);
        MockMultipartFile arquivo = imagemPng();

        mvc.perform(multipart("/usuario/imagem").file(arquivo).servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        String nome = repository.findByEmail(email).orElseThrow().getUrlImg();
        byte[] conteudo = imagens.findById(nome).orElseThrow().getConteudo();
        assertThat(conteudo).isNotEmpty();
        assertThat(Path.of("target/test-uploads", nome)).doesNotExist();

        var arquivoTruncado = new MockMultipartFile("file", "truncado.png", "image/png",
                Arrays.copyOf(arquivo.getBytes(), 12));
        mvc.perform(multipart("/usuario/imagem").file(arquivoTruncado).servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erro").isString());
        assertThat(repository.findByEmail(email).orElseThrow().getUrlImg()).isEqualTo(nome);

        User outraConta = criarUsuario("sem-imagem@example.com");
        mvc.perform(get("/usuario/imagem").servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + tokens.gToken(outraConta)))
                .andExpect(status().isNotFound());

        String novaSessao = tokens.gToken(usuarios.login(email, SENHA));
        mvc.perform(get("/usuario/imagem").servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + novaSessao))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(content().bytes(conteudo));

        mvc.perform(delete("/usuario/imagem").servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + novaSessao))
                .andExpect(status().isNoContent());
        assertThat(imagens.findById(nome)).isEmpty();
        mvc.perform(get("/usuario/imagem").servletPath("/usuario/imagem")
                        .header("Authorization", "Bearer " + novaSessao))
                .andExpect(status().isNotFound());
    }

    @Test
    void imagemAntigaEmDiscoPermaneceDisponivelAteSerSubstituida() throws Exception {
        User usuario = criarUsuario("imagem-legada@example.com");
        String nome = UUID.randomUUID() + ".png";
        Path pasta = Files.createDirectories(Path.of("target/test-uploads"));
        Path arquivoAntigo = pasta.resolve(nome);
        MockMultipartFile arquivo = imagemPng();
        Files.write(arquivoAntigo, arquivo.getBytes());
        usuario.setUrlImg(nome);
        repository.saveAndFlush(usuario);

        assertThat(images.carregar(nome).getContentAsByteArray()).isEqualTo(arquivo.getBytes());
        usuarios.salvarImagem(usuario, arquivo);

        assertThat(arquivoAntigo).doesNotExist();
        String novoNome = repository.findByEmail(usuario.getEmail()).orElseThrow().getUrlImg();
        assertThat(imagens.findById(novoNome)).isPresent();
    }

    @Test
    void imagemAntigaSobreviveAoRollback() throws Exception {
        User usuario = criarUsuario("imagem@example.com");
        MockMultipartFile arquivo = imagemPng();
        usuarios.salvarImagem(usuario, arquivo);
        String imagemAntiga = repository.findByEmail(usuario.getEmail()).orElseThrow().getUrlImg();

        String imagemNova = new TransactionTemplate(transactionManager).execute(status -> {
            try {
                usuarios.salvarImagem(usuario, arquivo);
            } catch (java.io.IOException e) {
                throw new IllegalStateException(e);
            }
            String nome = repository.findByEmail(usuario.getEmail()).orElseThrow().getUrlImg();
            status.setRollbackOnly();
            return nome;
        });

        assertThat(repository.findByEmail(usuario.getEmail()).orElseThrow().getUrlImg()).isEqualTo(imagemAntiga);
        assertThat(images.carregar(imagemAntiga).exists()).isTrue();
        assertThatThrownBy(() -> images.carregar(imagemNova)).isInstanceOf(ResponseStatusException.class);
        usuarios.deletarImagem(usuario);
        assertThatThrownBy(() -> images.carregar(imagemAntiga)).isInstanceOf(ResponseStatusException.class);
    }

    private MockMultipartFile imagemPng() throws java.io.IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(8, 8, BufferedImage.TYPE_INT_RGB), "png", bytes);
        return new MockMultipartFile("file", "teste.png", "image/png", bytes.toByteArray());
    }

    private User criarUsuario(String email) {
        usuarios.salvarUsuario("Teste", email, SENHA);
        return usuarios.login(email, SENHA);
    }

    private String emitirCodigo(String email) {
        when(emails.enviarEmail(eq(email), anyString(), anyString())).thenReturn(true);
        usuarios.recuperarSenhaEmail(email);
        ArgumentCaptor<String> mensagem = ArgumentCaptor.forClass(String.class);
        verify(emails, org.mockito.Mockito.atLeastOnce()).enviarEmail(eq(email), anyString(), mensagem.capture());
        return mensagem.getValue().substring("Seu código é: ".length(), "Seu código é: ".length() + 6);
    }
}
