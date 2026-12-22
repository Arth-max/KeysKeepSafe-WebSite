//importações de imagens, arquivos e funções
import { useImperativeHandle, useRef, useEffect, useState } from 'react'
import abrirSenha from '../../assets/verSenha.png'
import desverSenha from '../../assets/desverSenha.png'
import copiar from '../../assets/copiar-e-colar.png'
import './Password.css'

export default function PasswordInput({ inputRef, autoHideMs, copiavel = false, iniciarVisivel = false, className='', ...props }) {
  const [verSenha, setVerSenha] = useState(iniciarVisivel)
  const [copiado, setCopiado] = useState(null)
  const innerRef = useRef(null)
  const timerCopia = useRef(null)

  useImperativeHandle(inputRef, () => innerRef.current, [])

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

      {copiavel && (
        <button type="button" className="divSenhas copiar" onClick={copiarSenha}
                aria-label="Copiar senha" title="Copiar senha"> 
          <img className="LCEImg" src={copiar} alt=""/>
        </button>
      )}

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
