//importações de imagens, arquivos e funções
import './tela.css'
import { useNavigate, useLocation } from 'react-router-dom'
import Config from '../../assets/Config.png'
import Edit from '../../assets/Edit.png'
import Sun from '../../assets/Sol.png'
import Moon from '../../assets/Lua.png'
import Lixeira from '../../assets/Lixeira.png'
import Logo from '../../assets/senha.png'
import Relogio from '../../assets/relogio.png'
import API, { setMsg, OpenCloseInputs, clearMsg, clearInputs } from '../../hooks/user.js'
import useTheme from '../../hooks/useTheme.js'
import { useState, useRef, useEffect } from 'react'
import Footer from '../../components/Footer/Footer.jsx'
import Msg from '../../components/Msg.jsx'
import PasswordInput from '../../components/Password/Password.jsx'
import Modal from '../../components/Modal/Modal.jsx'

//Função para carregar a imagem de fundo 
async function loadBackground() {
    const resp = await API.get('/usuario/imagem', { responseType: 'blob'})
    return URL.createObjectURL(resp.data)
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
    function handleKeyPress(acao) {
        return (e) => {
            e.preventDefault()
            if (!loading) acao()
        }
    }

    //validação do token do cofre (para manter a confirmação da senha do usuário ativa por 5 minutos)
    function cofreValido() {
        return !!tokenCofre.current.token && Date.now() < tokenCofre.current.expira
    }

    function invalidarCofre() {
        clearTimeout(tokenCofre.current.timer)
        tokenCofre.current = { token: null, expira: 0, timer: null}
    }

    //Headers do cofre
    function cofreHeaders() {
        return { headers: { 'X-Cofre-Token': tokenCofre.current.token } }
    }

    //função para fechar o cofre (limpar o token e expiração)
    function fecharCofre() {
        invalidarCofre()
        setPass([])
        setSenhasSalvas(false)
    }

    //Função de utilização do token com o cofre aberto 
    //(se o token for válido, executa a ação, caso contrário, abre a tela de confirmação de senha)
    function withCofre(acao) {
        if (cofreValido()) return acao()
        acaoPendente.current = acao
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
        navigate('/login')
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
        clearMsg('msg')
        setNome(inicialUser.nome ?? '')
        setEmail(inicialUser.email ?? '')
        setOpenPerfil(false)
    }
    //Abrir tela de configurações
    function abrirConfig() {
        if (OpenConfig) {
            setOpenConfig(false)
        } else {
            setOpenConfig(true)
        }
    }
    //Abrir tela para confirmar senha do usuário
    function infoConfirmSenhas() {
        setTela(prev => !prev)
        setGerador(false)
        setOpenConfig(false)
        setMsgCS(null)
    }
    //Função para voltar da tela de confirmar senha para tela principal
    function voltarSGSenhas() {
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
        fecharCofre()
        setSenhasSalvas(false)
        setPass([])
    }

    //Funções relacionadas a API\\
    //Função para enviar o arquivo da imagem de fundo(API)
    async function sendImage(e) {
        const input = e.target
        const file = e.target.files[0]
        if (!file || uploading) return

        if (!['image/png', 'image/jpeg'].includes(file.type)) {
            setMsg('msgImg', 'Use uma imagem PNG ou JPG', 'erro')
            input.value = ''
            return
        }

         if (file.size > MAX) {
            setMsg('msgImg', 'A imagem deve ter no máximo 2MB', 'erro')
            input.value = ''
            return
        }

        const form = new FormData()
        form.append('file', file)
        setUploading(true)

        try {
            await API.post('/usuario/imagem', form)
            setMsg('msgImg', 'Imagem enviada. Aguardando atualização', 'sucesso')

            try {
                setBackgroundImg(await loadBackground())
                e.target.value = ''
            } catch (erro) {
                setMsg('msgImg', 'Imagem adicionada. Porém não foi possível visualiza-la no momento', 'erro')
            }
        } catch (error) {
            setMsg('msgImg', error.response?.status === 413 ? 'Imagem muito grande' : 'Não foi possível envia imagem', 'erro')
        } finally {
            input.value = ''
            setUploading(false)
        }
    }

    //Função para remover a imagem de fundo(API)
    async function removeImg() {
        if (uploading) return
        try {
            await API.delete(`/usuario/imagem`)
            setBackgroundImg('')
            setMsg('msgImg', 'Imagem de fundo removida com sucesso', 'sucesso')
        } catch (error) {
            setMsg('msgImg', 'Erro ao remover imagem de fundo, tente novamente', 'erro')
        }
    }

    //Função para editar o perfil do usuário(API)
    async function editarPerfil() {
        const novoNome = nome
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

        setLoading(true)
        try {
            const response = await API.put(`/usuario`, {email: novoEmail, nome: novoNome}, cofreHeaders())

            if (response.data.token) {
                sessionStorage.setItem('token', response.data.token)
            }

            OpenCloseInputs('msg', 'open')
            setMsg('msg', 'Perfil atualizado com sucesso', 'sucesso')
            setUsuario({
                ...usuario,
                nome: novoNome,
                email: novoEmail
            })
        } catch (error) {
            if (error.response?.status === 403) {
                fecharCofre()
                withCofre(editarPerfil)
            } else if (error.response?.status === 409) {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', 'Email já cadastrado, por favor se quiser atualizar use outro email', 'erro')
            } else {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', 'Erro ao atualizar perfil, por favor tente novamente', 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    //Função para deletar o usuário(API)
    async function deleteUsers() {
        if (!window.confirm("Tem certeza que deseja deletar sua conta? Esta ação não pode ser desfeita.")) return
        else {
            try {
                await API.delete(`/usuario`, cofreHeaders())

                sessionStorage.removeItem('token')
                setPass([])
                alert("Usuário deletado com sucesso!")
                navigate('/')
            } catch (error) {
                if (error.response?.status === 403) {
                    fecharCofre()
                    withCofre(deleteUsers)
                }
                else if (error.response?.status === 429) setMsg('msgConfig', 'Muitas tentativas feitas, tente novamente mais tarde', 'erro')
                else setMsg('msgConfig', 'Erro ao deletar usuário, por favor tente novamente', 'erro')
            }
        }
    }
    
    //Função para confirmar a senha do usuário(API)
    async function confirmSenha() {
        if (loading) return
        const senhaDigitada = inputConfirmSenha.current.value

        if (senhaDigitada === "") {
            setMsg('msgCS', 'Por favor digite a sua senha do site', 'erro')
            return
        }

        setLoading(true)
        try {
            const { data } = await API.post(`/usuario/confirmar-senha`, { senha: senhaDigitada })
            clearTimeout(tokenCofre.current.timer)

            const ms = Math.max(0, data.expiracao * 1000 - 10_000)
            tokenCofre.current = {
                token: data.token, 
                expira: Date.now() + ms,
                timer: setTimeout(fecharCofre, ms)
            }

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
        try {
            const response = await API.get(`/usuario/buscar-senhas`, cofreHeaders())
            setPass(response.data)
            setSenhasSalvas(true)
        } catch(error) {
            if (error.response?.status === 403) {
                fecharCofre()
                erroCS('Sua confirmação expirou, tente novamente') 
                withCofre(abrirSenhasSalvas)
            } else {
                setTela(true)
                erroCS('Não foi possível carregar sua senhas')
            }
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
            })

            setSenha(response.data)

            setMsg('msgGS', 'Senha gerada com sucesso!', 'sucesso')
        } catch (error) {
            setMsg('msgGS', 'Erro ao gerar senha, por favor tente novamente', 'erro')
        } finally {
            setGerarLoading(false)
        }
    }

    //Função para mandar salvar a senha
    async function salvarSenha() {
        if (loading) return
        const descricao = inputDescricao.current.value

        if (descricao === "") { setMsg('msgGS', 'Por favor digite uma descrição', 'erro'); return }
        if (descricao.length > 100) { setMsg('msgGS', 'Descrição muito grande', 'erro'); return }
        if (senha === "") { setMsg('msgGS', 'Por favor gere ou crie uma senha', 'erro'); return }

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
                setMsg('msgGS', 'Erro ao salvar senha, por favor tente novamente', 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    //Função para mandar deletar a senha criada/gerada
    async function deletarSenha(id) {
        if (loading) return
        if (!window.confirm("Deseja realmente deletar essa senha?")) return
        await removerSenha(id)
    } 

    //Função para remover a senha criada/gerada(API)
    async function removerSenha(id) {
        setLoading(true)
        try {
            await API.delete(`/usuario/deletar-senha?id=${encodeURIComponent(id)}`, cofreHeaders())
            setPass(prev => prev.filter(item => item.id !== id))
            setMsg('msgSS', 'Senha deletada com sucesso!', 'sucesso')
        } catch(error) {
            if (error.response?.status === 403) {
                invalidarCofre()
                withCofre(() => removerSenha(id))
            } else {
                setMsg('msgSS', 'Erro ao deletar senha, por favor tente novamente', 'erro')
            }
        } finally {
            setLoading(false)
        }
    }

    //mantém os dados atualizados mesmo após sofrer efeitos por navegador
    useEffect(() => {
        let ativo = true

        const token = sessionStorage.getItem('token')
        if (!token) {
            navigate('/login')
            return
        }

        async function loadUser() {
            try {
                const response = await API.get(`/usuario`)
                if (!ativo) return

                setUsuario(response.data)
                setNome(response.data.nome ?? '')
                setEmail(response.data.email ?? '')

                if (response.data.urlImg) {
                    const url = await loadBackground()
                    if (!ativo) {
                        URL.revokeObjectURL(url)
                        return
                    }
                    setBackgroundImg(url)
                }
        } catch (error) {
            if (ativo) {
                console.error("Erro ao carregar o usuário: ", error)
            }
        }
    }
        void loadUser()
        return () => {
            ativo = false
        }
    }, [navigate])

    useEffect(() => { return () => { if (backgroundImg) URL.revokeObjectURL(backgroundImg) }}, [backgroundImg])
    useEffect(() => () => clearTimeout(tokenCofre.current.timer), [])

    return (
        <div id="main" className={`App ${backgroundImg ? 'com-fundo' : ''}`} 
             style={backgroundImg ? { backgroundImage: `url(${backgroundImg})` } : {}}>
            {/* Cabeçalho */}
            <header className="cabecalho">
                <img className="cImg" src={Logo} alt="KeysKeepSafe"/> 
                <h1>KeysKeepSafe</h1>
                <div className="botoes">
                    <button className="editButton" onClick={() => setBackgroundConfig(prev => !prev)} aria-label="Mudar Wallpaper do site">
                        <img src={Edit} alt="Mudar Imagem de fundo"/>
                    </button>
                    <button className="configButton" onClick={abrirConfig}><img src={Config} alt="Configurações"/></button>
                </div>
            </header>

            {/* Configurações */}
            <div id="Config" className="configurations" style={{ display: OpenConfig ? 'flex' : 'none' }}>
                <h2> Configurações </h2>
                <button className="themeButton" onClick={alternar}> 
                    <img src={temaClaro ? Sun : Moon} alt=""/> {temaClaro ? 'Tema escuro' : 'Tema claro'}
                </button>
                <button className="logButton" onClick={() => navigate('/historico')}> <img src={Relogio} alt=""/> Suas Atividades </button>
                <button className="deleteButton" onClick={deleteUsers}> <img src={Lixeira} alt=""/> Deletar Conta </button>
                <p id="msgConfig"></p>
            </div>

            {/* Mudar imagem de fundo */}
            <div id="backgroundConfig" className="configurations" style={{ display: backgroundConfig ? 'flex' : 'none' }}>
                <h2>Mudar Imagem de fundo</h2>
                <label htmlFor="File" className="btn-file"> {uploading ? "Carregando..." : "Escolher arquivo"} </label>
                <input id="File" type="file" accept="image/png, image/jpeg" onChange={sendImage} disabled={uploading} className="input-file"/>
                {backgroundImg && <button id="DelImg" className="delImgButton" onClick={removeImg}> Remover Imagem </button>}
                <p id="msgImg"></p>
            </div>

            {/* Site */}
            <main className="principal">
                <h1>Bem-Vindo(a) {usuario.nome || 'Usuário'}</h1>

                {/* Card de informações do usuário */}
                <section className="cards">
                    <div className="card">
                        <h2>🙋‍♂️ Seu Perfil</h2>
                        <p> Visualize e edite suas informações de usuário </p>
                        <button onClick={infoPerfil}> Visualizar </button>
                    </div>
                
                    {/* Card para visualizar ou criar/gerar senhas */}
                    <div className="card">
                        <h2>🔑 Gerador de Senhas</h2>
                        <p> Crie ou gere suas senhas aqui </p>
                        <button onClick={createS}> Ir gerar/criar Senhas </button>
                    </div>

                    {/* Card Visualizar Senhas */}
                     <div className="card">
                        <h2>👁️‍🗨️ Visualizar Senhas Salvas </h2>
                        <p> Visualize as suas senhas no site aqui </p>
                        <button onClick={infoConfirmSenhas}> Visualizar senhas salvas </button>
                    </div>
                </section>

            {/* Telas advindas dos cards */}
            {/* ------------ */}
            {/* Informações do Usuário */}
            {OpenPerfil && (
                <Modal titulo="Suas informações" onClose={fecharInfo} className="informacoes">
                    <h1>Suas informações</h1>
                    <label htmlFor="nome">Nome</label>
                    <input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

                    <div className="botoes">
                        <button onClick={editarPerfil} disabled={loading}> {loading ? "Editando..." : "Editar"}</button>
                        <button onClick={fecharInfo}> Fechar </button>
                    </div>
                    <p id="msg"></p>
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
                        <input id="Dsenha" type="text" name="senha" autoComplete="off" placeholder="Descrição da sua senha" ref={inputDescricao} spellCheck={false}></input>
                        <PasswordInput id="Gsenha" name="senhaGerada" autoComplete="new-password" placeholder="Sua senha gerada/criada aqui"  spellCheck={false} 
                                       value={senha} onChange={(e) => setSenha(e.target.value)} copiavel iniciarVisivel />
                        <div className="botoes">
                            <button className="imgButton" onClick={gerarSenha} disabled={gerarLoading}> {gerarLoading ? "Gerando..." : "Gerar Senha"} </button>
                            <button className="saveButton" onClick={salvarSenha} disabled={loading}> {loading ? "Salvando..." : "Salvar Senha"} </button>
                            <button onClick={voltarGS}> Voltar </button>
                        </div>
                        <p id="msgGS"></p>
                </Modal>
            )}

            {/* Tela para confirmar senha */}
            {tela && (
                <Modal titulo="Confirmar senha" onClose={voltarSGSenhas} className="confirmSenha">
                    <form className="form-coluna" onSubmit={handleKeyPress(confirmSenha)}>
                        <p>Digite a sua senha do site (Etapa de segurança)</p>
                        <PasswordInput id="Csenha" name="senha" placeholder="Sua senha" autoComplete="current-password" inputRef={inputConfirmSenha} />  
                        <div className="botoes">
                            <button type="submit" className="imgButton" disabled={loading}> {loading ? "Verificando..." : "Confirmar Senha"} </button>
                            <button type="button" onClick={voltarSGSenhas}> Voltar </button>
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
                                    <PasswordInput id={`s-${item.id}`} value={item.senha} readOnly copiavel autoHideMs={15000} />
                                    <button type="button" onClick={() => deletarSenha(item.id)} disabled={loading} aria-label={`Deletar ${item.descricao}`}>
                                        <img className="LCEImg" src={Lixeira} alt="Deletar Senha"/>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button onClick={voltarSS}> Voltar </button>
                    <p id="msgSS"></p>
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