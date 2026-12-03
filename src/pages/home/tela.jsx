//importações de imagens, arquivos e funções
import './tela.css'
import { useNavigate, useLocation } from 'react-router-dom'
import Config from '../../assets/Config.png'
import Edit from '../../assets/Edit.png'
import Sun from '../../assets/Sol.png'
import Moon from '../../assets/Lua.png'
import Lixeira from '../../assets/Lixeira.png'
import desverSenha from '../../assets/desverSenha.png'
import verSenha from '../../assets/verSenha.png'
import Logo from '../../assets/senha.png'
import Relogio from '../../assets/relogio.png'
import API, { setMsg, OpenCloseInputs, clearMsg, clearInputs } from '../../hooks/user.js'
import { useState, useRef, useEffect } from 'react'
import Footer from '../../components/Footer/Footer.jsx'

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
    const theme = Location.state?.tema || false //Inicialização do estado do tema (claro ou escuro)

    //Estados globais do usuário (nome, email, Imagem)
    const inicialUser = Location.state?.usuario || {}
    const [usuario, setUsuario] = useState(inicialUser)
    const [nome, setNome] = useState(inicialUser.nome ?? '')
    const [email, setEmail] = useState(inicialUser.email ?? '')
    const [backgroundImg, setBackgroundImg] = useState('')

    //Estados da tela (cards, botões, inputs, senhas, etc)
    const [loading, setLoading] = useState(false)
    const [gerarLoading, setGerarLoading] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [temaClaro, setTemaClaro] = useState(theme)
    const [OpenPerfil, setOpenPerfil] = useState(false)
    const [OpenConfig, setOpenConfig] = useState(false)
    const [tela, setTela] = useState(false)
    const [gerador, setGerador] = useState(false)
    const [senhasSalvas, setSenhasSalvas] = useState(false)
    const [changeTheme, setChangeTheme] = useState(false)
    const [VerSenha, setVerSenha] = useState(false)
    const [Sol, setSol] = useState(false)
    const [senha, setSenha] = useState('')
    const [pass, setPass] = useState([])
    const [senhaVisivel, setSenhaVisivel] = useState(null)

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

    //Headers do cofre
    function cofreHeaders() {
        return { headers: { 'X-Cofre-Token': tokenCofre.current.token } }
    }

    //função para fechar o cofre (limpar o token e expiração)
    function fecharCofre() {
        clearTimeout(tokenCofre.current.timer)
        tokenCofre.current = { token: null, expira: 0, timer: null }
        setPass([])
        setSenhaVisivel(null)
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
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('tema')
        navigate('/login')
        setPass([])
        setSenhaVisivel(null)
    }
    //Função para mudar o tema principal do site
    function changeColor() {
        setTemaClaro(prev => !prev)
        setSol(prev => !prev)
        sessionStorage.setItem('tema', !temaClaro)
    }
    //Abrir tela para mudar a imagem de fundo do site
    function mudarTema() {
        setChangeTheme(prev => !prev)
        setOpenConfig(false)
        clearMsg('msgImg')
    }
    //Abrir tela para editar o perfil
    function infoPerfil() {
        setOpenPerfil(true)
        setChangeTheme(false)
        setOpenConfig(false)
        setTela(false)
        setGerador(false)
    }
    //Fechar tela para editar o perfil
    function fecharInfo() {
        clearMsg('msg')
        setOpenPerfil(false)
    }
    //Abrir tela de configurações
    function abrirConfig() {
        if (OpenConfig) {
            setOpenConfig(false)
        } else {
            setOpenConfig(true)
            fecharInfo()
            setChangeTheme(false)
        }
    }
    //Abrir tela para confirmar senha do usuário
    function infoConfirmSenhas() {
        setTela(prev => !prev)
        setGerador(false)
        setOpenConfig(false)
        setChangeTheme(false)
    }
    //Função para voltar da tela de confirmar senha para tela principal
    function voltarSGSenhas() {
        acaoPendente.current = null
        clearInputs('Csenha')
        clearMsg('msgCS')
        setTela(false)
    }
    //Abrir tela do gerador de senha
    function createS() {
        setGerador(prev => !prev)
        setOpenConfig(false)
        setOpenPerfil(false)
        setChangeTheme(false)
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

    //Função para mostrar ou esconder a senha
    function mostrarSenha() {
        setVerSenha(!VerSenha)
    }
    //Função para mostrar ou esconder as senhas exclusivamente da tela Senhas Salvas
    function mostrarSenhas(id) {
        setSenhaVisivel(senhaVisivel === id ? null : id)
    }
    //Função para voltar da tela Senhas Salvas para tela principal
    function voltarSS() {
        setSenhasSalvas(false)
        setPass([])
        setSenhaVisivel(null)
        clearInputs('Csenha')
        clearMsg('msgCS')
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
            setBackgroundImg(await loadBackground())
            e.target.value = ''
            setMsg('msgImg', 'Imagem adicionada com sucesso', 'sucesso')
        } catch (error) {
            setMsg('msgImg', error.response?.status === 413 ? 'Imagem muito grande' : 'Não foi possível envia imagem', 'erro')
        } finally {
            input.value = ''
            setUploading(false)
        }
    }

    //Função para remover a imagem de fundo(API)
    async function removeImg() {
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
        setLoading(true)
        try {
            const novoNome = nome
            const novoEmail = email

            if (novoNome === usuario.nome && novoEmail === usuario.email) {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', 'Nenhuma alteração foi feita no seu perfil', 'erro')
                setLoading(false)
                return
            }
            if (novoNome === '' || novoEmail === '') {
                OpenCloseInputs('msg', 'open')
                setMsg('msg', 'Por favor preencha todos os campos', 'erro')
                setLoading(false)
                return
            }

            setLoading(true)
            const response = await API.put(`/usuario`, {
                email: novoEmail,
                nome: novoNome
            })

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
            OpenCloseInputs('msg', 'open')
            setMsg('msg', 'Erro ao atualizar perfil, por favor tente novamente', 'erro')
        } finally {
            setLoading(false)
        }
    }

    //Função para deletar o usuário(API)
    async function deleteUsers() {
        const confirmDelete = window.confirm("Tem certeza que deseja deletar sua conta? Esta ação não pode ser desfeita.")

        if (!confirmDelete) {
            return
        } else {
            try {
                await API.delete(`/usuario`)

                sessionStorage.removeItem('token')
                setPass([])
                setSenhaVisivel(null)
                alert("Usuário deletado com sucesso!")
                navigate('/')
            } catch (error) {
                setMsg('msgConfig', 'Erro ao deletar usuário, por favor tente novamente', 'erro')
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

            const ms = Math.max(0, data.expira * 1000 - 10_000)
            tokenCofre.current = {
                token: data.token, 
                expira: Date.now() + ms,
                timer: setTimeout(fecharCofre, ms)
            }

            clearInputs('Csenha')
            clearMsg('msgCS')
            setTela(false)

            const pendente = acaoPendente.current
            acaoPendente.current = null

            if (pendente) await pendente()
            else await abrirSenhasSalvas()
        } catch (error) {
            if (error.response?.status == 400) setMsg('msgCS', 'Senha incorreta', 'erro')
            else if (error.response?.status == 429) setMsg('msgCS', 'Muitas tentativas feitas, tente novamente mais tarde', 'erro')
            else setMsg('msgCS', 'Não foi possível verificar sua senha. Tente novamente', 'erro')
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
                withCofre(abrirSenhasSalvas)
                setMsg('msgCS', 'Sua sessão expirou, por favor confirme sua senha novamente', 'erro')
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
            setSenhaVisivel(null)
            setMsg('msgSS', 'Senha deletada com sucesso!', 'sucesso')
        } catch(error) {
            if (error.response?.status === 403) {
                fecharCofre()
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
            navigate('/')
            return
        }

        async function loadUser() {
            try {
                const response = await API.get(`/usuario`)
                if (!ativo) return

                setUsuario(response.data)
                setNome(response.data.nome ?? '')
                setEmail(response.data.email ?? '')
                
                if (sessionStorage.getItem('tema') !== null) {
                    const tema = sessionStorage.getItem('tema') === 'true'
                    setTemaClaro(tema)
                    setSol(tema)
                }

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
        <div id="main" className={temaClaro ? 'AppBlank' : 'App'} style={backgroundImg ? { backgroundImage: `url(${backgroundImg})` } : {}}>
            {/* Cabeçalho */}
            <header className="cabecalho">
                <img className="cImg" src={Logo} alt="" /> 
                <h1>KeysKeepSafe</h1>
                <div className="botoes">
                    <button className="editButton" onClick={mudarTema}><img src={Edit} alt="Mudar Tema"/></button>
                    <button className="configButton" onClick={abrirConfig}><img src={Config} alt="Configurações"/></button>
                </div>
            </header>

            {/* Configurações */}
            <div id="Config" className="configurations" style={{ display: OpenConfig ? 'flex' : 'none' }}>
                <h2> Configurações </h2>
                <button className="themeButton" onClick={changeColor}> <img src={Sol ? Sun : Moon} alt=""/> Mudar Tema </button>
                <button className="logButton" onClick={() => navigate('/historico')}> <img src={Relogio} alt=""/> Suas Atividades </button>
                <button className="deleteButton" onClick={deleteUsers}> <img src={Lixeira} alt=""/> Deletar Conta </button>
                <p id="msgConfig"></p>
            </div>

            {/* Mudar imagem de fundo */}
            <div id="changeTheme" className="configurations" style={{ display: changeTheme ? 'flex' : 'none' }}>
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
                <div className="overlay">
                    <div id="informaçõesPerfil" className="informacoes" style={{ display: OpenPerfil ? 'flex' : 'none' }}>
                        <h1>Suas informações</h1>
                        <label htmlFor="nome">Nome</label>
                        <input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} />
                        <label htmlFor="email">Email</label>
                        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

                        <div className="botoes">
                            <button onClick={editarPerfil} disabled={loading}> {loading ? "Editando..." : "Editar"}</button>
                            <button onClick={fecharInfo}> Fechar </button>
                        </div>
                        <p id="msg" className="beforeCodigo"></p>
                        </div>
                </div>
            )}

            {/* Tela Gerador de Senhas */}
            {gerador && (
                <div className="overlay">
                    <div className="geradorSenha" style={{display: gerador ? 'flex' : 'none'}}>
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
                            <input id="Dsenha" type="text" name="senha" placeholder="Descrição da sua senha" ref={inputDescricao}></input>
                            <input id="Gsenha" type="text" name="senha" autoComplete="off" placeholder="Sua senha gerada/criada aqui" value={senha} onChange={(e) => setSenha(e.target.value)}></input>
                            <div className="botoes">
                                <button className="imgButton" onClick={gerarSenha} disabled={loading}> {loading ? "Gerando..." : "Gerar Senha"} </button>
                                <button className="saveButton" onClick={salvarSenha} disabled={loading}> {loading ? "Salvando..." : "Salvar Senha"} </button>
                                <button onClick={voltarGS}> Voltar </button>
                            </div>
                            <p id="msgGS"></p>
                        </div>
                    </div>
                )}
                    

                {/* Tela para confirmar senha */}
                {tela && (
                    <form id="confirm" className="overlay" onSubmit={handleKeyPress(confirmSenha)}>
                        <div className="confirmSenha" style={{display: tela ? 'flex' : 'none'}}>
                            <p>Digite a sua senha do site (Etapa de segurança)</p>
                            <div className='senhas'>
                                <input id="Csenha" autoComplete="current-password" type={VerSenha ? 'text' : 'password'} name="senha" placeholder="Sua senha" ref={inputConfirmSenha}></input>
                                <button type="button" className='divSenhas' onClick={mostrarSenha}><img className="LCEImg" src={VerSenha ? desverSenha : verSenha} alt="" /></button>
                            </div>
                            <div className="botoes">
                                <button form="confirm" type="button" className="imgButton" onClick={confirmSenha} disabled={loading}> {loading ? "Verificando..." : "Confirmar Senha"} </button>
                                <button form="confirm" type="button" onClick={voltarSGSenhas}> Voltar </button>
                            </div>
                                <p id="msgCS"></p>
                        </div>
                    </form>
                )}

                {/* Tela Senhas Salvas */}
                {senhasSalvas && (
                    <div className="overlay">
                        <div className="senhasSalvas" style={{display: senhasSalvas ? 'flex' : 'none'}}>
                            <h1> Suas Senhas Salvas </h1>
                            <div id="divSenhas">
                                {pass.map((item) => (
                                    <div className="senhaSalva" key={item.id}>
                                        <div className="campoSenha">
                                            <label>{item.descricao}</label>
                                        <input type={senhaVisivel === item.id ? 'text' : 'password'} value={item.senha} readOnly />
                                        <button type="button" onClick={() => mostrarSenhas(item.id)}>
                                            <img className="LCEImg" src={senhaVisivel === item.id ? desverSenha : verSenha} alt=""/>
                                        </button>
                                        <button type="button" onClick={() => deletarSenha(item.id)} disabled={loading}>
                                            <img className="LCEImg" src={Lixeira} alt="Deletar Senha"/>
                                        </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={voltarSS}> Voltar </button>
                            <p id="msgSS"></p>
                            {pass.length === 0 && <p className="noPasswords">Nenhuma senha salva</p>}
                        </div>
                    </div>
                )}

                <button className="logout" onClick={logout}> Sair </button>
            </main>
            <Footer />
        </div>
    )
}

export default Tela