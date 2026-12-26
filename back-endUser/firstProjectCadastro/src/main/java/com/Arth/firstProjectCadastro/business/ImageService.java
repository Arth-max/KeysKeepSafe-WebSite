package com.Arth.firstProjectCadastro.business;

import com.Arth.firstProjectCadastro.infrastructure.entitys.ImagemFundo;
import com.Arth.firstProjectCadastro.infrastructure.repositorys.ImagemFundoRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class ImageService {
    private static final long MAX_BYTES = 2 * 1024 * 1024;
    private static final int MAX_LADO = 4000;
    private static final long MAX_PIXELS = 8_000_000L;
    private static final Pattern NOME_VALIDO = Pattern.compile("^[0-9a-f-]{36}\\.(png|jpg)$");
    private static final Logger log = LoggerFactory.getLogger(ImageService.class);

    private final Path pasta;
    private final ImagemFundoRepository imagens;

    public ImageService(@Value("${app.upload.dir}") String dir, ImagemFundoRepository imagens) {
        this.pasta = Path.of(dir).toAbsolutePath().normalize();
        this.imagens = imagens;
    }

    @Transactional(propagation = Propagation.MANDATORY, rollbackFor = IOException.class)
    public String salvar(MultipartFile file) throws IOException {
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem inválida");
        }

        try (InputStream arquivo = file.getInputStream();
             ImageInputStream in = new MemoryCacheImageInputStream(arquivo)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(in);
            if (!readers.hasNext()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Arquivo não é uma imagem");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(in);

                String formato = reader.getFormatName().toLowerCase(Locale.ROOT);

                if (!formato.equals("png") && !formato.equals("jpeg")) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use imagens PNG ou JPG");
                }
                BufferedImage img;
                try {
                    int largura = reader.getWidth(0);
                    int altura = reader.getHeight(0);
                    if (largura <= 0 || altura <= 0) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dimensões de imagem inválidas");
                    }
                    if (largura > MAX_LADO || altura > MAX_LADO || (long) largura * altura > MAX_PIXELS) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Imagem muito grande");
                    }
                    img = reader.read(0);
                } catch (IOException e) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ler a imagem");
                }
                String ext = formato.equals("png") ? "png" : "jpg";
                String nome = UUID.randomUUID() + "." + ext;

                var conteudo = new ByteArrayOutputStream();
                try (var saida = new MemoryCacheImageOutputStream(conteudo)) {
                    if (!ImageIO.write(img, ext, saida)) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Formato não suportado");
                    }
                }
                imagens.save(new ImagemFundo(nome, conteudo.toByteArray()));
                return nome;
            } finally {
                reader.dispose();
            }
        }
    }

    public Resource carregar(String nome) {
        if (nome == null || !NOME_VALIDO.matcher(nome).matches()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return imagens.findById(nome)
                .<Resource>map(imagem -> new ByteArrayResource(imagem.getConteudo()))
                .orElseGet(() -> carregarArquivo(nome));
    }

    private Resource carregarArquivo(String nome) {
        Path arquivo = pasta.resolve(nome).normalize();
        if (!arquivo.startsWith(pasta) || !Files.isRegularFile(arquivo) || !Files.isReadable(arquivo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        return new FileSystemResource(arquivo);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void apagar(String nome) {
        if (nome == null || !NOME_VALIDO.matcher(nome).matches()) return;
        if (imagens.apagarPorNome(nome) != 0) return;

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                apagarArquivo(nome);
            }
        });
    }

    private void apagarArquivo(String nome) {
        try {
            Files.deleteIfExists(pasta.resolve(nome).normalize());
        } catch(IOException e) {
            log.warn("Não foi possível deletar a imagem do armazenamento", e);
        }
    }
}
