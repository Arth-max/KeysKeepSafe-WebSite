//importações de imagens, arquivos e funções
import './Login.css'
import Logo from '../../assets/senha.png'
import { useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import API, { validarSenha, setMsg, clearMsg } from '../../hooks/user.js'
import Footer from '../../components/Footer/Footer.jsx'
import PasswordInput from '../../components/Password/Password.jsx'

function Login() {
  const Location = useLocation()
  const inicialTela = Location.state?.tela || 'login'

  const [tela, setTela] = useState(inicialTela) //estado da tela (login, cadastro, esqueciSenha)
  const [loading, setLoading] = useState(false) //estado do botão
  const navigate = useNavigate() //navegador
  const [etapa, setEtapa] = useState(1) //estado da etapa do esqueci senha
  const [emailRec, setEmailRec] = useState('') //guarda o email na recuperação de senha

  //login
  const inputEmail = useRef()
  const inputSenha = useRef()

  //cadastro
  const CinputName = useRef()
  const CinputEmail = useRef()
  const CinputSenha = useRef()

  //esqueci senha
  const codigo = useRef()
  const NinputSenha = useRef()
  const Email = useRef()

 //Introdução da tecla Enter
  function handleKeyPress(acao) {
    return (e) => {
      e.preventDefault()
      if (!loading) acao()
    }
  }

  //Funções relacionadas aos estados da tela\\
  //ativar tela login
  function telaLogin() {
    setTela('login')
    clearMsg('msgEsqueciSenha')
    clearMsg('msgCadastro')
    setEtapa(1)
    setEmailRec('')
  }
  //ativar tela cadastro
  function telaCadastro() {
    setTela('cadastro')
    clearMsg('msgLogin')
  }
  //ativar tela esqueci senha
  function forgotPassword() {
    setTela('esqueciSenha')
    clearMsg('msgLogin')
    clearMsg('msgCadastro')
  }
 //função para direcionar para a tela de apresentação do site
  function telaApresentacao() {
    navigate('/')
    clearMsg('msgLogin')
    clearMsg('msgCadastro')
  }

  //Funções relacionadas a API\\
  //função fazer login pela API
  async function findUsers() {
    if (loading) return

    try {
      const email = inputEmail.current.value
      const senha = inputSenha.current.value

      if (email == '' || senha == '') {
        setMsg('msgLogin', 'Por favor digite todos os campos', 'erro')
        return
      }

      setLoading(true)
      const response = await API.post('/usuario/login', {
        email: email,
        senha: senha
      })

      sessionStorage.setItem('token', response.data.token)

      inputEmail.current.value = ''
      inputSenha.current.value = ''

      navigate('/tela', {
        state: {
          usuario: {
            nome: response.data.nome,
            email: response.data.email,
            urlImg: response.data.urlImg
          }
        }
      })
    } catch (error) {
      if (error.response?.status === 401) {
        setMsg('msgLogin', 'Por favor revise se todos os campos estão corretos', 'erro')
      }
      else if (error.response?.status === 429) {
        const seg = error.response.headers['retry-after']
        setMsg('msgLogin', `Tente novamente em ${seg ?? 'alguns'} segundos`, 'erro')
      } else {
        setMsg('msgLogin', 'Sem conexão com o servidor. Tente novamente mais tarde', 'erro')
      }
    } finally {
      setLoading(false)
    }
  }

  //função criar usuários pela API
  async function createUsers() {
    if (CinputName.current.value === "" || CinputEmail.current.value === "" || CinputSenha.current.value === "") {
      setMsg('msgCadastro', 'Por favor digite todos os campos', 'erro')
      setLoading(false)
      return
    }
    if (CinputSenha.current.value.length < 8) {
      setMsg('msgCadastro', 'Senha inválida, digite ao menos 8 caracteres', 'erro')
      setLoading(false)
      return
    }
    if (!validarSenha(CinputSenha.current.value)) {
      setMsg('msgCadastro', 'Senha inválida, por favor digite uma senha forte: (A-Z, a-z, 0-9, !)', 'erro')
      setLoading(false)
      return
    }
    setLoading(true)
    try {
        await API.post('/usuario', {
          nome: CinputName.current.value.trim(),
          email: CinputEmail.current.value.trim().toLowerCase(),
          senha: CinputSenha.current.value
        })
        setMsg('msgCadastro', 'Usuário cadastrado com sucesso', 'sucesso')

        CinputName.current.value = ''
        CinputEmail.current.value = ''
        CinputSenha.current.value = ''
        setLoading(false)
    } catch (error) {
      if (error.response?.status === 400) {
        setMsg('msgCadastro', 'Erro ao cadastrar usuário. Tente novamente', 'erro')
      }
      else if (error.response?.status == 409) {
        setMsg('msgCadastro', 'Email já em uso', 'erro')
        return
      }
      else if (error.response?.status == 429) {
        setMsg('msgCadastro', 'Muitas contas criadas no momento, volte mais tarde', 'erro')
        return
      }
        setMsg('msgCadastro', 'Indisponibilidade do servidor no momento. Tente novamente mais tarde', 'erro')
    } finally {
      setLoading(false)
    }
  }

  //função para enviar email para recuperar senha pela API
  async function setEmail() {
    if (loading) return
    const email = Email.current.value.trim().toLowerCase();
    if (email === '') {
        setMsg('msgEsqueciSenha', 'por favor digite um email', 'erro')
        setLoading(false)
        return
    }
    setLoading(true)
    try {
        await API.post('/usuario/recuperar-senha', null, {params: {email}})

        setEtapa(2)
        setEmailRec(email)
        setMsg('msgEsqueciSenha', 'Um código foi enviado para o seu email', 'sucesso')
    } catch (error) {
      if (!error.response) {
        setMsg('msgEsqueciSenha', 'Sem conexão com o servidor. Tente novamente mais tarde', 'erro')
        return
      }
      else if (error.response.status === 429) { 
        setMsg('msgEsqueciSenha', 'Muitas tentativas, tente novamente mais tarde', 'erro')
        return 
      }
        setMsg('msgEsqueciSenha', 'Se o email estiver cadastrado, você receberá instruções por lá', 'sucesso')
    } finally {
        setLoading(false)
    }
  }

  //função atualizar senha dos usuários pela API
  async function updatePassUsers() {
    const email = emailRec
    const cod = codigo.current.value
    const Nsenha = NinputSenha.current.value

    if (cod === '') {
      setMsg('msgEsqueciSenha', 'Por favor digite o código enviado pelo email', 'erro')
      setLoading(false)
      return
    }
    if (Nsenha.length < 8) {
      setMsg('msgEsqueciSenha', 'Senha inválida, por favor digite uma senha com ao menos 8 caracteres', 'erro')
      setLoading(false)
      return
    }
    if (!validarSenha(Nsenha)) {
      setMsg('msgEsqueciSenha', 'Senha inválida, por favor digite uma senha forte: (A-Z, a-z, 0-9, !)', 'erro')
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      await API.put('/usuario/atualizar-senha', {
        email: email,
        codigo: cod,
        novaSenha: Nsenha
      })

      setEmailRec('')
      setEtapa(1)
      setMsg('msgEsqueciSenha', 'Usuário atualizado com sucesso', 'sucesso')
    } catch (error) {
      if (error.response?.status === 400) setMsg('msgEsqueciSenha', 'Código inválido ou expirado, solicite um novo', 'erro')
      else if (error.response?.status === 429) setMsg('msgEsqueciSenha', 'Muitas tentativas feitas, tente novamente mais tarde', 'erro')
      else setMsg('msgEsqueciSenha', 'Não foi possível atualizar a sua senha, tente novamente', 'erro')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='App login-page'>
      {/* Botões de cadastro e Login */}
      <div className='botoes'>
        <button id="btnApresentacao" className='botoesPrincipais' onClick={telaApresentacao}>Sobre</button>
        <button id="btnLogin" className={`botoesPrincipais ${tela !== 'cadastro' ? 'btn-clicked' : ''}`} onClick={telaLogin}>Fazer Login</button>
        <button id="btnCadastro" className={`botoesPrincipais ${tela === 'cadastro' ? 'btn-clicked' : ''}`} onClick={telaCadastro}>Não possui conta?</button>
      </div>

      {/* Tela Login */}
      <form className='login' style={{ display: tela === 'login' ? 'flex' : 'none' }} onSubmit={handleKeyPress(findUsers)}>
        <div className='title'>
          <img className="logoImg" src={Logo} alt="" /> 
          <h1>KeysKeepSafe</h1>
        </div>
        <div className="divider"></div>
        <h2>Login</h2>
        <input name="email" autoComplete="email" type="email" placeholder='Seu Email' ref={inputEmail} />
        <PasswordInput name="senha" placeholder='Senha' autoComplete="current-password" inputRef={inputSenha} />
        <button onClick={forgotPassword} className='a-forgotPass' type="button">Esqueci minha senha</button>
        <button type="submit" className='btn-login' disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        <p id="msgLogin"></p>
      </form>

      {/* Tela Cadastro */}
      <form className='cadastro' style={{ display: tela === 'cadastro' ? 'flex' : 'none' }} onSubmit={handleKeyPress(createUsers)}>
        <div className='title'>
          <img className="logoImg" src={Logo} alt="" /> 
          <h1>KeysKeepSafe</h1>
        </div>
        <div className="divider"></div>
        <h2>Faça seu Cadastro!</h2>
        <input name="name" autoComplete="name" type="text" placeholder='Nome' ref={CinputName} />
        <input name="Email" autoComplete="email" type="email" placeholder='Email' ref={CinputEmail} />
        <PasswordInput name="senha" placeholder='Senha' autoComplete="new-password" inputRef={CinputSenha} />
        <button className="btn-cadastro" type="submit" disabled={loading}>{loading ? 'Cadastrando...' : 'Cadastrar'}</button>
        <p id="msgCadastro"></p>
      </form>

      {/* Tela Esqueci Senha */}
         <form className='forgotPass' onSubmit={handleKeyPress(etapa === 1 ? setEmail : updatePassUsers)} 
               style={{ display: tela === 'esqueciSenha' ? 'flex' : 'none' }}>
          <div className='title'>
            <img className="logoImg" src={Logo} alt="" /> 
            <h1>KeysKeepSafe</h1>
          </div>

          <div className="divider"></div>
          <h2>Redefinir senha</h2>
          {/* Etapa 1 */}
          {etapa === 1 && (
            <>
              <input id='email' autoComplete="email" name="Email" type="email" placeholder='Digite seu Email' ref={Email} />
            </>
          )}

          {/* Etapa 2 */}
          {etapa === 2 && (
            <>
          <input id='codigo' autoComplete="one-time-code" type="text" inputMode='numeric' maxLength={6} 
                 pattern="[0-9]{6}" placeholder='Digite o código enviado pelo email' ref={codigo} />
          <PasswordInput id="Nsenha" placeholder='Digite sua nova senha' autoComplete="new-password" inputRef={NinputSenha} />
            </>
          )}

          <button type="submit" className='btn-forgotPass' disabled={loading}>
            {etapa === 1 ? (loading ? 'Enviando...' : 'Enviar Email') : (loading ? 'Atualizando...' : 'Atualizar Senha')}</button>
          <button type="button" onClick={telaLogin}>Voltar</button>
          <p id="msgEsqueciSenha"></p>
        </form>
      <Footer />
    </div>
  )
}
export default Login