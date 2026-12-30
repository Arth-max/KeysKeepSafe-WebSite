//importações de imagens, arquivos e funções
import { useImperativeHandle, useRef, useEffect, useState } from 'react'
import abrirSenha from '../../assets/verSenha.png'
import desverSenha from '../../assets/desverSenha.png'
import copiar from '../../assets/copiar-e-colar.png'
import './Password.css'

//Função principal do componente
export default function PasswordInput({ inputRef, autoHideMs, copiavel = false, iniciarVisivel = false, className='', ...props }) {
  const [verSenha, setVerSenha] = useState(iniciarVisivel) //constante do estado inicial da senha (password, text)
  const [copiado, setCopiado] = useState(null) //constante de cópia
  const innerRef = useRef(null) //constante de referência
  const timerCopia = useRef(null) //constante do timer de cópia (2s)

  useImperativeHandle(inputRef, () => innerRef.current, [])

  //Função para copiar senha
  async function copiarSenha() {
    const valor = innerRef.current?.value
    if (!valor) return 

    clearTimeout(timerCopia.current)
    try {
      await navigator.clipboard.writeText(valor)
      setCopiado('ok')
    } catch {
      setCopiado('erro')
    }
    timerCopia.current = setTimeout(() => setCopiado(null), 2000)
  }

  useEffect(() => () => clearTimeout(timerCopia.current), [])
  
  useEffect(() => {
    if (!verSenha || !Number.isFinite(autoHideMs) || autoHideMs <= 0) return 
    const timer = setTimeout(() => setVerSenha(false), autoHideMs)
    
    return () => clearTimeout(timer)
  }, [verSenha, autoHideMs])

  return (
    <div className={`senhas ${copiavel ? 'copiavel' : ''} ${className}`}>
      <input {...props} ref={innerRef} type={verSenha ? 'text' : 'password'} aria-label={props['aria-label'] ?? props.placeholder} />

      {/* Selo copiável */}
      {copiavel && (
        <button type="button" className="divSenhas copiar" onClick={copiarSenha}
                aria-label="Copiar senha" title="Copiar senha"> 
          <img className="LCEImg" src={copiar} alt=""/>
        </button>
      )}

      {/* Componente Geral */}
      <button type="button" className="divSenhas" onClick={() => setVerSenha(v => !v)}
              aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={verSenha}>
        <img className="LCEImg" src={verSenha ? desverSenha : abrirSenha} alt="" />
      </button>

      <span className="aviso-copia" role="status">
        {copiado === 'ok' ? 'Copiado!' : copiado === 'erro' ? 'Não foi possível copiar' : ''}
      </span>
    </div>
  )
}
