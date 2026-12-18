//Arquivo de conexão do front-end com o back-end(API)
import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8081'
})

const ROTAS_AUTH = ['/usuario/login', '/usuario/recuperar-senha', '/usuario/atualizar-senha']

//Intercepta o token enviado pelo backend no login
API.interceptors.request.use(
    (config) => {
        const token = sessionStorage.getItem("token")

        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

////verifica se o token expirou e valida rotas
API.interceptors.response.use(
  r => r,
  error => {
    const caminho = (error.config?.url ?? '').split()[0]
    const publica = ROTAS_AUTH.some(rota => caminho.endsWith(rota))
    if (error.response?.status === 401 && !publica) {
      sessionStorage.removeItem('token')
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  }
)

//Função para buscar logs
export async function buscarLogs() {
    const response = await API.get('/usuario/logs');
    return response.data;
}

//Abre e fecha inputs
export function OpenCloseInputs(id, tipo) {
    const ID = document.getElementById(id)
    if (!ID) return

    ID.style.display = tipo === 'close' ? 'none' : 'block'
}

//Mensagens de sucesso ou erro
export function setMsg(id, mensagem, tipo) {
    const msg = document.getElementById(id)
    if (!msg) return
    msg.classList.remove('msg-erro', 'msg-sucesso')
    msg.classList.add(tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro')
    msg.style.color = ''
    msg.textContent = mensagem
}

//função para validar senha conforme regras
export function validarSenha(senha) {
    return (
      /\d/.test(senha) && /[A-Z]/.test(senha) && /[a-z]/.test(senha)
      && /[!@#$%^&*()\-_=+[{\]}|;:'"<>.,/?~]/.test(senha)
    )
  }

//Limpa mensagens
export function clearMsg(id) {
    const Cmsg = document.getElementById(id)
    if (!Cmsg) return

    Cmsg.textContent = ''
}

//Limpa inputs
export function clearInputs(id) {
    const Cinput = document.getElementById(id)
    if (!Cinput) return

    Cinput.value = ''
}

export default API