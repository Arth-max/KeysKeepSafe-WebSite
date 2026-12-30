//importações de imagens, arquivos e funções
import './tela.css'
import { useNavigate, useLocation } from 'react-router-dom'
import Config from '../../assets/Config.png'
import Edit from '../../assets/Edit.png'
import Sun from '../../assets/Sol.png'
import Moon from '../../assets/Lua.png'
import Lixeira from '../../assets/Lixeira.png'
import Relogio from '../../assets/relogio.png'
import Perfil from '../../assets/perfil.png'
import Olho from '../../assets/olho.png'
import Senha from '../../assets/password.png'
import API, { setMsg, OpenCloseInputs, clearMsg, clearInputs, mensagemErro } from '../../hooks/user.js'
import useTheme from '../../hooks/useTheme.js'
import { useState, useRef, useEffect } from 'react'
import Footer from '../../components/Footer/Footer.jsx'
import Msg from '../../components/Msg.jsx'
import PasswordInput from '../../components/Password/Password.jsx'
import Modal from '../../components/Modal/Modal.jsx'

async function loadBackground(signal) {
    const { data } = await API.get('/usuario/imagem', { responseType: 'blob', signal })
    if (!(data instanceof Blob) || !data.size || !['image/png', 'image/jpeg'].includes(data.type)) {
        throw new Error('Resposta de imagem inválida')
    }
    return data
}

function cofreAindaValido(cofre) {
    return !!cofre.token && Date.now() < cofre.expira
}

function criarCofre(data, fechar) {
    const ms = Math.max(0, data.expiracao * 1000 - 10_000)
    return {
        token: data.token,
        expira: Date.now() + ms,
        timer: setTimeout(fechar, ms)
    }
}

function Tela() {
    const Location = useLocation() //Estado local
    const navigate = useNavigate() //navegador
    const MAX = 2 * 1024 * 1024 //Tamanho máximo do arquivo de imagem (2MB)
    const tokenCofre = useRef({ token: null, expira: 0, timer: null}) //Inicialização do token do cofre
    const acaoPendente = useRef(null) //Inicialização da ação pendente (para quando o usuário confirmar a senha)
    const erroCS = (texto) => setMsgCS({texto, tipo: 'erro'}) //Constante para exibir mensagens ao usuário

    //Estados globais do usuário (nome, email, Imagem)
    const inicialUser = Location.state?.usuario || {}
    const [usuario, setUsuario] = useState(inicialUser)
    const [nome, setNome] = useState(inicialUser.nome ?? '')
    const [email, setEmail] = useState(inicialUser.email ?? '')
    const [backgroundImg, setBackgroundImg] = useState('')
    const [temImagemSalva, setTemImagemSalva] = useState(false)
    const [msgImg, setMsgImg] = useState(null)
    const requisicaoImagem = useRef(null)
    const { temaClaro, alternar } = useTheme()

    //Estados da tela (cards, botões, inputs, senhas, etc)
    const [loading, setLoading] = useState(false)
    const [gerarLoading, setGerarLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [OpenPerfil, setOpenPerfil] = useState(false)
    const [OpenConfig, setOpenConfig] = useState(false)
    const [msgCS, setMsgCS] = useState(null)
    const [tela, setTela] = useState(false)
    const [gerador, setGerador] = useState(false)
    const [senhasSalvas, setSenhasSalvas] = useState(false)
    const [backgroundConfig, setBackgroundConfig] = useState(false)
    const [senha, setSenha] = useState('')
    const [pass, setPass] = useState([])
    const [carregandoUsuario, setCarregandoUsuario] = useState(true)
    const [erroUsuario, setErroUsuario] = useState('')
    const [tentativaUsuario, setTentativaUsuario] = useState(0)

    //Estados dos inputs
    const inputConfirmSenha = useRef()
    const inputDescricao = useRef()
    const [valor, setValor] = useState(8)
    const [useNumeros, setUseNumeros] = useState(false)
    const [useEspeciais, setUseEspeciais] = useState(false)
    const [useMaiusculas, setUseMaiusculas] = useState(false)
    const [useMinusculas, setUseMinusculas] = useState(false)

    //Funções relacionadas aos estados da tela\\
    //Função que atualizar o range do gerador de senhas
    const handleRange = (event) => {
        setValor(Number(event.target.value))
    }

    //Introdução da tecla Enter
    function handleSubmit(e, acao) {
        e.preventDefault()
        if (!loading) acao()
    }

    //Validação do token do cofre (para manter a confirmação da senha do usuário ativa por 5 minutos)
    function cofreValido() {
        return cofreAindaValido(tokenCofre.current)
    }

    //Função para invalidar o token do cofre
    function invalidarCofre() {
        clearTimeout(tokenCofre.current.timer)
        tokenCofre.current = { token: null, expira: 0, timer: null}
    }

    //Headers do cofre
    function cofreHeaders() {
        return { headers: { 'X-Cofre-Token': tokenCofre.current.token } }
    }

    //Função para fechar o cofre (limpar o token e expiração)
    function fecharCofre() {
        invalidarCofre()
        setPass([])
        setSenhasSalvas(false)
    }

    //Função de utilização do token com o cofre aberto 
    //(se o token for válido, executa a ação, caso contrário, abre a tela de confirmação de senha)
    function withCofre(acao) {
        if (cofreValido()) return acao()
        fecharCofre()
        acaoPendente.current = acao
        setMsgCS(null)
        setTela(true)
    }

    //Função para Deslogar o usuário
    function logout() {
        fecharCofre()
        acaoPendente.current = null
        sessionStorage.removeItem('token')
        setOpenPerfil(false)
        setOpenConfig(false)
        setBackgroundConfig(false)
        setTela(false)
        setGerador(false)
        setSenhasSalvas(false)
        navigate('/login', { replace: true })
        setPass([])
    }
    
    //Abrir tela para editar o perfil
    function infoPerfil() {
        setOpenPerfil(true)
        setOpenConfig(false)
        setTela(false)
        setGerador(false)
    }
    //Fechar tela para editar o perfil
    function fecharInfo() {
        if (loading) return
        clearMsg('msg')
        setNome(usuario.nome ?? '')
        setEmail(usuario.email ?? '')
        setOpenPerfil(false)
    }
    //Abrir tela de configurações
    function abrirConfig() {
        setBackgroundConfig(false)
        if (OpenConfig) {
            setOpenConfig(false)
        } else {
            setOpenConfig(true)
        }
    }
    //Abrir tela para confirmar senha do usuário
    function infoConfirmSenhas() {
        setGerador(false)
        setOpenConfig(false)
        withCofre(abrirSenhasSalvas)
    }
    //Função para voltar da tela de confirmar senha para tela principal
    function voltarSGSenhas() {
        if (loading) return
        acaoPendente.current = null
        clearInputs('Csenha')
        setMsgCS(null)
        setTela(false)
    }
    //Abrir tela do gerador de senha
    function createS() {
        setGerador(prev => !prev)
        setOpenConfig(false)
        setOpenPerfil(false)
    }
    //Função para voltar do gerador de senhas para tela principal
    function voltarGS() {
        if (loading || gerarLoading) return
        setUseMaiusculas(false)
        setUseMinusculas(false)
        setUseEspeciais(false)
        setUseNumeros(false)
        setSenha('')
        setValor(8)
        clearInputs('Dsenha')
        clearMsg('msgGS')
        setGerador(false)
    }
    //Função para voltar da tela Senhas Salvas para tela principal
    function voltarSS() {
        if (loading) return
        fecharCofre()
        setSenhasSalvas(false)
        setPass([])
    }

    //Funções relacionadas a API\\
    //Função para enviar o arquivo da imagem de fundo(API)
    async function sendImage(e) {
        const input = e.target
        const file = input.files[0]
        if (!file || requisicaoImagem.current) return

        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            setMsgImg({ texto: 'Use uma imagem PNG ou JPG', tipo: 'erro' })
            input.value = ''
            return
        }

        if (!file.size || file.size > MAX) {
            setMsgImg({ texto: 'Escolha uma imagem de até 2 MB', tipo: 'erro' })
            input.value = ''
            return
        }

        const form = new FormData()
        form.append('file', file)
        const requisicao = new AbortController()
        requisicaoImagem.current = requisicao
        const { signal } = requisicao
        setUploading(true)
        setMsgImg({ texto: 'Enviando imagem...', tipo: 'info' })

        try {
            await API.post('/usuario/imagem', form, { signal })
            if (signal.aborted) return
            setTemImagemSalva(true)

            try {
                const imagem = await loadBackground(signal)
                if (signal.aborted) return
                setBackgroundImg(URL.createObjectURL(imagem))
                setMsgImg({ texto: 'Imagem de fundo atualizada com sucesso', tipo: 'sucesso' })
            } catch {
                if (signal.aborted) return
                setBackgroundImg('')
                setMsgImg({ texto: 'Imagem salva. Recarregue a página para visualizar.', tipo: 'erro' })
            }
        } catch (error) {
            if (!signal.aborted) {
                setMsgImg({ texto: mensagemErro(error, 'Não foi possível enviar a imagem'), tipo: 'erro' })
            }
        } finally {
            requisicaoImagem.current = null
            input.value = ''
            if (!signal.aborted) setUploading(false)
        }
    }

    async function removeImg() {
        if (requisicaoImagem.current) return
        const requisicao = new AbortController()
        requisicaoImagem.current = requisicao
        const { signal } = requisicao
        setUploading(true)
        setMsgImg({ texto: 'Removendo imagem...', tipo: 'info' })

        try {
            await API.delete('/usuario/imagem', { signal })
            if (signal.aborted) return
            setBackgroundImg('')
            setTemImagemSalva(false)
            setMsgImg({ texto: 'Imagem de fundo removida com sucesso', tipo: 'sucesso' })
        } catch (error) {
            if (!signal.aborted) {
                setMsgImg({ texto: mensagemErro(error, 'Erro ao remover imagem de fundo, tente novamente'), tipo: 'erro' })
            }
        } finally {
            requisicaoImagem.current = null
            if (!signal.aborted) setUploading(false)
        }
    }

    //Função para editar o perfil do usuário(API)
    function editarPerfil() {
        const novoNome = nome.trim()
        const novoEmail = email.trim().toLowerCase()

        if (novoNome === usuario.nome && novoEmail === usuario.email) {
            OpenCloseInputs('msg', 'open')
            setMsg('msg', 'Nenhuma alteração foi feita no seu perfil', 'erro')
            setLoading(false)
            return
        }
        if (!novoNome || !novoEmail) {
            OpenCloseInputs('msg', 'open')
            setMsg('msg', 'Por favor preencha todos os campos', 'erro')
            setLoading(false)
            return
        }

        if (novoNome.length < 3) {
            setMsg('msg', 'O nome deve ter pelo menos 3 caracteres', 'erro')
            return
        }
        withCofre(() => enviarPerfil(novoNome, novoEmail))
    }

    async function enviarPerfil(novoNome, novoEmail) {
        setLoading(true)
        try {
            const response = await API.put(`/usuario`, {email: novoEmail, nome: novoNome}, cofreHeaders())

            if (response.data.token) {
                sessionStorage.setItem('token', response.data.token)
            }
            fecharCofre()

            OpenCloseInputs('msg', 'open')
            setMsg('msg', 'Perfil atualizado com sucesso', 'sucesso')
            setUsuario(response.data)
            setNome(response.data.nome)
            setEmail(response.data.email)
        } catch (error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(() => enviarPerfil(novoNome, novoEmail))
            } else if (error.response?.status === 409) {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', 'Email já cadastrado, por favor se quiser atualizar use outro email', 'erro')
            } else {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', mensagemErro(error, 'Erro ao atualizar perfil, por favor tente novamente'), 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    //Função para deletar o usuário(API)
    function deleteUsers() {
        if (loading) return
        if (!window.confirm("Tem certeza que deseja deletar sua conta? Esta ação não pode ser desfeita.")) return
        withCofre(removerUsuario)
    }

    async function removerUsuario() {
        setLoading(true)
        try {
            await API.delete(`/usuario`, cofreHeaders())

            sessionStorage.removeItem('token')
            fecharCofre()
            alert("Usuário deletado com sucesso!")
            navigate('/', { replace: true })
        } catch (error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(removerUsuario)
            } else {
                setMsg('msgConfig', mensagemErro(error, 'Erro ao deletar usuário, por favor tente novamente'), 'erro')
            }
        } finally {
            setLoading(false)
        }
    }
    
    //Função para confirmar a senha do usuário(API)
    async function confirmSenha() {
        if (loading) return
        const senhaDigitada = inputConfirmSenha.current.value

        if (senhaDigitada === "") {
            erroCS('Por favor digite a sua senha do site')
            return
        }

        setLoading(true)
        try {
            const { data } = await API.post(`/usuario/confirmar-senha`, { senha: senhaDigitada })
            if (typeof data?.token !== 'string' || !data.token || !Number.isFinite(data.expiracao) || data.expiracao <= 10) {
                erroCS('Resposta inválida do servidor. Tente novamente.')
                return
            }
            clearTimeout(tokenCofre.current.timer)

            tokenCofre.current = criarCofre(data, fecharCofre)

            clearInputs('Csenha')
            setMsgCS(null)
            setTela(false)

            const pendente = acaoPendente.current
            acaoPendente.current = null

            if (pendente) await pendente()
            else await abrirSenhasSalvas()
        } catch (error) {
            if (error.response?.status == 400) erroCS('Senha incorreta')
            else if (error.response?.status == 429) erroCS('Muitas tentativas feitas, tente novamente mais tarde')
            else erroCS('Não foi possível verificar sua senha. Tente novamente')
        } finally {
            setLoading(false)
        }
    }

    //Função para retornar as senhas salvas do usuário(API)
    async function abrirSenhasSalvas() {
        setLoading(true)
        const token = tokenCofre.current.token
        try {
            const response = await API.get(`/usuario/buscar-senhas`, cofreHeaders())
            if (tokenCofre.current.token !== token || !cofreValido()) return
            if (!Array.isArray(response.data)) throw new Error('Resposta inválida')
            setPass(response.data)
            setSenhasSalvas(true)
        } catch(error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(abrirSenhasSalvas)
                erroCS('Sua confirmação expirou, tente novamente')
            } else {
                acaoPendente.current = abrirSenhasSalvas
                setTela(true)
                erroCS('Não foi possível carregar sua senhas')
            }
        } finally {
            setLoading(false)
        }
    }

    //Função para gerar a senha(API)
    async function gerarSenha() {
        if (gerarLoading) return

        if (!useNumeros && !useEspeciais && !useMaiusculas && !useMinusculas) {
            setMsg('msgGS', 'Selecione pelo menos uma opção para gerar a senha', 'erro')
            return
        }

        setGerarLoading(true)
        try {
            const response = await API.post(`/usuario/gerar-senha`, {
                tamanho: valor,
                numeros: useNumeros,
                especiais: useEspeciais,
                maiusculas: useMaiusculas,
                minusculas: useMinusculas
            }, { responseType: 'text' })

            if (typeof response.data !== 'string' || response.data.length !== valor) {
                setMsg('msgGS', 'Resposta inválida do servidor. Tente novamente.', 'erro')
                return
            }
            setSenha(response.data)

            setMsg('msgGS', 'Senha gerada com sucesso!', 'sucesso')
        } catch (error) {
            setMsg('msgGS', mensagemErro(error, 'Erro ao gerar senha, por favor tente novamente'), 'erro')
        } finally {
            setGerarLoading(false)
        }
    }

    //Função para mandar salvar a senha
    async function salvarSenha() {
        if (loading) return
        const descricao = inputDescricao.current.value.trim()

        if (descricao === "") { setMsg('msgGS', 'Por favor digite uma descrição', 'erro'); return }
        if (descricao.length > 100) { setMsg('msgGS', 'Descrição muito grande', 'erro'); return }
        if (!senha.trim()) { setMsg('msgGS', 'Por favor gere ou crie uma senha', 'erro'); return }
        if (senha.length > 1000) { setMsg('msgGS', 'A senha deve ter no máximo 1000 caracteres', 'erro'); return }

        withCofre(() => enviarSenha(descricao, senha))
    }

    //Função para enviar a senha criada/gerada(API)
    async function enviarSenha(descricao, Vsenha) {
        setLoading(true)
        try {
            await API.post(`/usuario/salvar-senha`, { senha: Vsenha, descricao }, cofreHeaders())

            setUseMaiusculas(false); setUseMinusculas(false)
            setUseEspeciais(false); setUseNumeros(false)
            setSenha(''); setValor(8)
            clearInputs('Dsenha')
            setMsg('msgGS', 'Senha salva com sucesso!', 'sucesso')
        } catch(error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(() => enviarSenha(descricao, Vsenha))
            } else {
                setMsg('msgGS', mensagemErro(error, 'Erro ao salvar senha, por favor tente novamente'), 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    //Função para mandar deletar a senha criada/gerada
    async function deletarSenha(id) {
        if (loading) return
        if (!window.confirm("Deseja realmente deletar essa senha?")) return
        withCofre(() => removerSenha(id))
    } 

    //Função para remover a senha criada/gerada(API)
    async function removerSenha(id, recarregar = false) {
        setLoading(true)
        try {
            await API.delete(`/usuario/deletar-senha?id=${encodeURIComponent(id)}`, cofreHeaders())
            setPass(prev => prev.filter(item => item.id !== id))
            if (recarregar && cofreValido()) await abrirSenhasSalvas()
            setMsg('msgSS', 'Senha deletada com sucesso!', 'sucesso')
        } catch(error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(() => removerSenha(id, true))
            } else {
                setMsg('msgSS', mensagemErro(error, 'Erro ao deletar senha, por favor tente novamente'), 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!sessionStorage.getItem('token')) {
            navigate('/login', { replace: true })
            return
        }

        const requisicao = new AbortController()
        const { signal } = requisicao

        async function loadUser() {
            setCarregandoUsuario(true)
            setErroUsuario('')
            try {
                const { data } = await API.get('/usuario', { signal })
                if (signal.aborted) return

                setUsuario(data)
                setNome(data.nome ?? '')
                setEmail(data.email ?? '')
                setTemImagemSalva(Boolean(data.urlImg))

                try {
                    const imagem = await loadBackground(signal)
                    if (signal.aborted) return
                    setBackgroundImg(URL.createObjectURL(imagem))
                    setTemImagemSalva(true)
                    setMsgImg(null)
                } catch (error) {
                    if (signal.aborted) return
                    setBackgroundImg('')
                    if (error.response?.status !== 404 || data.urlImg) {
                        const texto = error.response?.status === 404
                            ? 'A imagem salva está indisponível. Escolha uma nova imagem.'
                            : 'Não foi possível carregar a imagem de fundo. Recarregue a página para tentar novamente.'
                        setMsgImg({ texto, tipo: 'erro' })
                    } else {
                        setMsgImg(null)
                    }
                }
            } catch (error) {
                if (!signal.aborted) {
                    setErroUsuario(mensagemErro(error, 'Não foi possível carregar os dados da conta'))
                }
            } finally {
                if (!signal.aborted) setCarregandoUsuario(false)
            }
        }

        void loadUser()
        return () => requisicao.abort()
    }, [navigate, tentativaUsuario])

    useEffect(() => () => requisicaoImagem.current?.abort(), [])

    useEffect(() => { return () => { if (backgroundImg) URL.revokeObjectURL(backgroundImg) }}, [backgroundImg])
    useEffect(() => () => clearTimeout(tokenCofre.current.timer), [])

    return (
        <div id="main" className={`App dashboard-page ${backgroundImg ? 'com-fundo' : ''}`}
             style={backgroundImg ? { backgroundImage: `url(${backgroundImg})` } : {}}>
            {/* Cabeçalho */}
            <header className="cabecalho">
                <h1>KeysKeepSafe</h1>
                <div className="botoes">
                    <button className="editButton" disabled={carregandoUsuario || !!erroUsuario} onClick={() => { setOpenConfig(false); setBackgroundConfig(prev => !prev) }} aria-label="Mudar imagem de fundo" aria-expanded={backgroundConfig} aria-controls="backgroundConfig">
                        <img src={Edit} alt=""/>
                    </button>
                    <button className="configButton" onClick={abrirConfig} aria-label="Configurações" aria-expanded={OpenConfig} aria-controls="Config"><img src={Config} alt=""/></button>
                </div>

                {/* Configurações */}
                <div id="Config" className="configurations" style={{ display: OpenConfig ? 'flex' : 'none' }}>
                    <h2>Configurações</h2>
                    <button className="themeButton" onClick={alternar}>
                        <img src={temaClaro ? Moon : Sun} alt=""/> {temaClaro ? 'Tema escuro' : 'Tema claro'}
                    </button>
                    <button className="logButton" onClick={() => navigate('/historico')}> <img src={Relogio} alt=""/> Suas Atividades </button>
                    <button className="deleteButton" onClick={deleteUsers} disabled={loading || carregandoUsuario || !!erroUsuario}> <img src={Lixeira} alt=""/> Deletar Conta </button>
                    <p id="msgConfig" role="status"></p>
                </div>

                {/* Mudar imagem de fundo */}
                <div id="backgroundConfig" className="configurations" style={{ display: backgroundConfig ? 'flex' : 'none' }}>
                    <h2>Mudar Imagem de fundo</h2>
                    <label htmlFor="File" className="btn-file"> {uploading ? "Carregando..." : "Escolher arquivo"} </label>
                    <input id="File" type="file" accept="image/png, image/jpeg" onChange={sendImage} disabled={uploading} className="input-file"/>
                    {temImagemSalva && <button id="DelImg" className="delImgButton" onClick={removeImg} disabled={uploading}> Remover Imagem </button>}
                    <Msg msg={msgImg} />
                </div>
            </header>

            {/* Site */}
            <main className="principal">
                <h1>Bem-Vindo(a) {usuario.nome || 'Usuário'}</h1>
                {carregandoUsuario && <p role="status">Carregando sua conta...</p>}
                {erroUsuario && <div className="estado erro" role="alert"><p>{erroUsuario}</p><button onClick={() => setTentativaUsuario(t => t + 1)}>Tentar novamente</button></div>}

                {/* Card de informações do usuário */}
                <section className="cards">
                    <div className="card">
                        <h2><span className="card-icon"><img src={Perfil} alt="" /></span>Seu Perfil</h2>
                        <p> Visualize e edite suas informações de usuário </p>
                        <button onClick={infoPerfil} disabled={carregandoUsuario || !!erroUsuario}> Visualizar </button>
                    </div>
                
                    {/* Card para visualizar ou criar/gerar senhas */}
                    <div className="card">
                        <h2><span className="card-icon"><img src={Senha} alt="" /></span>Gerador de Senhas</h2>
                        <p> Crie ou gere suas senhas aqui </p>
                        <button onClick={createS} disabled={carregandoUsuario || !!erroUsuario}> Ir gerar/criar Senhas </button>
                    </div>

                    {/* Card Visualizar Senhas */}
                     <div className="card">
                        <h2><span className="card-icon"><img src={Olho} alt="" /></span>Visualizar Senhas Salvas</h2>
                        <p> Visualize as suas senhas no site aqui </p>
                        <button onClick={infoConfirmSenhas} disabled={loading || carregandoUsuario || !!erroUsuario}> Visualizar senhas salvas </button>
                    </div>
                </section>

            {/* Telas advindas dos cards */}
            {/* ------------ */}
            {/* Informações do Usuário */}
            {OpenPerfil && (
                <Modal titulo="Suas informações" onClose={fecharInfo} className="informacoes">
                    <h1>Suas informações</h1>
                    <form className="form-coluna" onSubmit={e => handleSubmit(e, editarPerfil)}>
                    <label htmlFor="nome">Nome</label>
                    <input id="nome" type="text" required maxLength={100} value={nome} onChange={(e) => setNome(e.target.value)} />
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />

                    <div className="botoes">
                        <button type="submit" disabled={loading}> {loading ? "Editando..." : "Editar"}</button>
                        <button type="button" onClick={fecharInfo} disabled={loading}> Fechar </button>
                    </div>
                    <p id="msg" role="status"></p>
                    </form>
                </Modal>
            )}

            {/* Tela Gerador de Senhas */}
            {gerador && (
                <Modal titulo="Gerador de Senhas" onClose={voltarGS} className="geradorSenha" fecharFora={false}>
                    <h1>Gerador de Senhas</h1>
                    <div className="opcoesSenha">
                        <label htmlFor="myRange"> Tamanho da Senha: </label>
                        <div className="range">
                            <input id="myRange" type="range" min="8" max="20" value={valor} onChange={handleRange}/>
                            <label> <span>{valor}</span> </label>
                        </div>

                        <div className="divider"></div>
                        <div className="divider"></div>

                        <label> <input type="checkbox" checked={useMaiusculas} onChange={(e) => {setUseMaiusculas(e.target.checked)}} value="letrasM" id="Maiusculas" />Maiúsculas </label>
                                    
                        <label> <input type="checkbox" checked={useMinusculas} onChange={(e) => {setUseMinusculas(e.target.checked)}} value="letrasm" id="Minusculas" />Minúsculas</label>
                                    
                        <label> <input type="checkbox" checked={useNumeros} onChange={(e) => {setUseNumeros(e.target.checked)}} value="numeros" id="numeros" />Números </label>
                                    
                        <label> <input type="checkbox" checked={useEspeciais} onChange={(e) => {setUseEspeciais(e.target.checked)}} value="simbolos" id="simbolos" />Simbolos </label>
                    </div>
                        <input id="Dsenha" type="text" name="descricao" autoComplete="off" placeholder="Descrição da sua senha" aria-label="Descrição da senha" maxLength={100} ref={inputDescricao} spellCheck={false}></input>
                        <PasswordInput id="Gsenha" name="senhaGerada" autoComplete="new-password" placeholder="Sua senha gerada/criada aqui"  spellCheck={false} 
                                       maxLength={1000} value={senha} onChange={(e) => setSenha(e.target.value)} copiavel iniciarVisivel />
                        <div className="botoes">
                            <button className="imgButton" onClick={gerarSenha} disabled={gerarLoading || loading}> {gerarLoading ? "Gerando..." : "Gerar Senha"} </button>
                            <button className="saveButton" onClick={salvarSenha} disabled={loading || gerarLoading}> {loading ? "Salvando..." : "Salvar Senha"} </button>
                            <button onClick={voltarGS} disabled={loading || gerarLoading}> Voltar </button>
                        </div>
                        <p id="msgGS" role="status"></p>
                </Modal>
            )}

            {/* Tela para confirmar senha */}
            {tela && (
                <Modal titulo="Confirmar senha" onClose={voltarSGSenhas} className="confirmSenha">
                    <form className="form-coluna" onSubmit={e => handleSubmit(e, confirmSenha)}>
                        <p>Digite a sua senha do site (Etapa de segurança)</p>
                        <PasswordInput id="Csenha" name="senha" placeholder="Sua senha" autoComplete="current-password" inputRef={inputConfirmSenha} />  
                        <div className="botoes">
                            <button type="submit" className="imgButton" disabled={loading}> {loading ? "Verificando..." : "Confirmar Senha"} </button>
                            <button type="button" onClick={voltarSGSenhas} disabled={loading}> Voltar </button>
                        </div>
                            <Msg msg={msgCS} />
                    </form>
                </Modal>
            )}

            {/* Tela Senhas Salvas */}
            {senhasSalvas && (
                <Modal titulo="Suas Senhas Salvas" onClose={voltarSS} className="senhasSalvas">
                    <h1> Suas Senhas Salvas </h1>
                    <div id="divSenhas">
                        {pass.map((item) => (
                            <div className="senhaSalva" key={item.id}>
                                <label htmlFor={`s-${item.id}`}>{item.descricao}</label>
                                <p className="dataCriacao">Criação: {item.dataCreate && new Date(item.dataCreate).toLocaleString('pt-BR')}</p>
                                <div className="campoSenha">
                                    <PasswordInput id={`s-${item.id}`} aria-label={item.descricao} value={item.senha} readOnly copiavel autoHideMs={15000} />
                                    <button type="button" onClick={() => deletarSenha(item.id)} disabled={loading} aria-label={`Deletar ${item.descricao}`}>
                                        <img className="LCEImg" src={Lixeira} alt="Deletar Senha"/>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button onClick={voltarSS} disabled={loading}> Voltar </button>
                    <p id="msgSS" role="status"></p>
                    {pass.length === 0 && <p className="noPasswords">Nenhuma senha salva</p>}
                </Modal>
            )}

                <button className="logout" onClick={logout}> Sair </button>
            </main>
            <Footer />
        </div>
    )
}

export default Tela
