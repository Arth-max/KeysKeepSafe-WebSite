# KeysKeepSafe

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Java](https://img.shields.io/badge/Java-26-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Status](https://img.shields.io/badge/Status-Em_desenvolvimento-yellow?style=for-the-badge)

## 📖 Sobre o projeto

O **KeyKeepSafe** é uma aplicação web full-stack desenvolvida para auxiliar usuários na geração, no armazenamento e no gerenciamento de senhas em um ambiente centralizado, com foco em segurança, privacidade e usabilidade.

A aplicação permite que cada usuário possua seu próprio cofre de senhas, protegido por autenticação e uma etapa adicional de confirmação de identidade para operações sensíveis.

O projeto também tem como objetivo aplicar conceitos de desenvolvimento web, arquitetura de software, segurança da informação, integração entre sistemas e persistência de dados em uma aplicação prática.

## ⚙️ Funcionalidades

### Gerenciamento de contas

- Cadastro e autenticação de usuários.
- Recuperação de senha por código de verificação enviado por e-mail.
- Atualização de informações do perfil.
- Upload e remoção de imagem de perfil/personalização.
- Exclusão de conta.

### Gerador de senhas

- Geração de senhas aleatórias com comprimento configurável entre 8 e 20 caracteres.
- Seleção de letras maiúsculas, minúsculas, números e caracteres especiais.
- Possibilidade de armazenar as senhas geradas no cofre pessoal.

### Cofre de senhas

- Confirmação da senha da conta para acessar o cofre.
- Armazenamento de senhas criptografadas, associadas a descrições.
- Visualização e cópia de senhas armazenadas.
- Exclusão de registros individuais.
- Autorização temporária para operações protegidas pelo cofre.

### Experiência do usuário

- Alternância entre temas claro e escuro.
- Interface responsiva.
- Personalização visual.
- Histórico de atividades da conta.

## 🛡️ Segurança

O KeyKeepSafe incorpora mecanismos de proteção em diferentes camadas da aplicação:

| Mecanismo | Finalidade |
| --- | --- |
| BCrypt | Armazenamento das senhas de autenticação por meio de hash. |
| AES-256-GCM | Criptografia autenticada das senhas armazenadas no cofre, com IV aleatório. |
| JWT | Autenticação e autorização das requisições à API. |
| Token do cofre | Autorização adicional e temporária, com validade de cinco minutos. |
| Versionamento de tokens | Invalidação de tokens em operações que alteram credenciais. |
| SecureRandom | Geração de valores aleatórios com finalidade criptográfica. |
| Rate limiting | Limitação de requisições e tentativas de autenticação. |
| Bean Validation | Validação dos dados recebidos pela API. |
| Controle de acesso | Restrição de acesso aos recursos pertencentes ao usuário autenticado. |
| Validação de imagens | Verificação e reprocessamento de arquivos enviados. |
| Variáveis de ambiente | Configuração externa de credenciais e chaves criptográficas. |
| Logs de atividades | Registro de eventos relevantes da conta. |

> O projeto está em desenvolvimento. Esses mecanismos contribuem para a proteção dos dados, mas não representam uma garantia absoluta de segurança. A utilização em produção exige testes, revisão de segurança, HTTPS e gerenciamento adequado de segredos.

## 💻 Tecnologias utilizadas

| Front-end | Back-end | Banco de dados e infraestrutura |
| --- | --- | --- |
| React | Java 26 | MySQL |
| JavaScript | Spring Boot | Docker |
| HTML5 | Spring Security | Git |
| CSS3 | Spring Data JPA | GitHub |
| Vite | Spring Mail | |
| Axios | Maven | |
| React Router | JWT / Java Cryptography | |

## 🏗️ Arquitetura

A aplicação utiliza uma arquitetura cliente-servidor, com separação entre a interface, a lógica de negócio e a persistência de dados.

```mermaid
flowchart TD
    A[Usuário] --> B[Front-end React]
    B <-->|API REST / JSON| C[Spring Boot]
    C --> D[Spring Security e filtros]
    D --> E[Controllers]
    E --> F[Services]
    F --> G[Repositories / JPA]
    G --> H[(MySQL)]
    F --> I[Serviço de e-mail]
    F --> J[Armazenamento de imagens]
```

O back-end é organizado em camadas, com responsabilidades distintas:

- **Controllers:** exposição dos endpoints REST e recebimento de requisições.
- **Services:** regras de negócio, autenticação, criptografia e gerenciamento de recursos.
- **Repositories:** comunicação com o banco de dados.
- **DTOs:** transferência e validação de dados entre as camadas e a API.
- **Entities:** representação dos dados persistidos.
- **Security:** autenticação, autorização e filtros de segurança.

## 🚀 Executando o projeto

### Pré-requisitos

- Node.js e npm.
- Java 26 e Maven, para execução local do back-end.
- MySQL.
- Docker, caso seja utilizada a execução em container.

### Front-end

No diretório que contém o arquivo `package.json`, execute:

```bash
npm install
npm run dev
```

Por padrão, o Vite disponibiliza a aplicação em `http://localhost:5173`.

A URL da API pode ser configurada por meio da variável `VITE_API_URL`. Em desenvolvimento, o Vite encaminha as requisições de `/api` para `http://localhost:8081`. A versão de produção utiliza por padrão `https://keyskeepsafe-website-production.up.railway.app`. Alterações em `VITE_API_URL` na Vercel exigem uma nova implantação.

### Back-end

No diretório que contém o arquivo `pom.xml`, configure as variáveis de ambiente exigidas pela aplicação e execute:

```bash
mvn spring-boot:run
```

### Back-end com Docker

No diretório que contém o Dockerfile, o `pom.xml` e a pasta `src`:

```bash
docker build -t keykeepsafe-backend .
docker run --name keykeepsafe-backend -p 8081:8081 --env-file .env keykeepsafe-backend
```

O Dockerfile utiliza uma construção em múltiplos estágios (*multi-stage build*), separando a compilação Maven do ambiente de execução Java.

### Configuração do ambiente

Antes de iniciar o back-end, configure:

- URL e credenciais do banco de dados MySQL.
- Segredo utilizado na assinatura dos tokens JWT.
- Chave de criptografia AES-256, no formato exigido pela aplicação.
- Credenciais do serviço de envio de e-mails.

Consulte o `application.properties` e as configurações do back-end para identificar os nomes exatos das variáveis exigidas.

> Não inclua credenciais reais no repositório. O arquivo `.env` deve permanecer fora do controle de versão. Ao utilizar Docker, configure a conectividade com o MySQL e o armazenamento persistente das imagens. A execução em container ainda está em fase de validação.

## 🎯 Objetivos do projeto

- Desenvolver uma aplicação full-stack integrando React e Spring Boot.
- Aplicar boas práticas de organização e manutenção de código.
- Aprimorar conhecimentos em autenticação, autorização e criptografia.
- Trabalhar com APIs REST, bancos de dados relacionais e persistência de informações.
- Explorar a conteinerização de aplicações com Docker.
- Evoluir continuamente a segurança, a usabilidade e a qualidade do software.

## 📌 Status do desenvolvimento

O KeyKeepSafe encontra-se em desenvolvimento contínuo, recebendo melhorias de segurança, arquitetura, interface e infraestrutura.

Entre os próximos objetivos estão a ampliação dos testes automatizados, a consolidação do ambiente Docker e a preparação para implantação em produção.

## 👨‍💻 Autor

Desenvolvido por **Arthur Willyan** como projeto pessoal de desenvolvimento de software e segurança da informação.

---

**KeyKeepSafe — geração, proteção e gerenciamento de senhas.**
