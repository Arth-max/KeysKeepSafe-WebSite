//importações de imagens, arquivos e funções
import { useEffect, useState } from 'react'
import abrirSenha from '../../assets/verSenha.png'
import desverSenha from '../../assets/desverSenha.png'
import './Password.css'

export default function PasswordInput({ inputRef, autoHideMs,  className='', ...props }) {
  const [verSenha, setVerSenha] = useState(false)
  
  useEffect(() => {
    if (!verSenha || !Number.isFinite(autoHideMs) || autoHideMs <= 0) return
    const timer = setTimeout(() => setVerSenha(false), autoHideMs)
    
    return () => clearTimeout(timer)
  }, [verSenha, autoHideMs])

  return (
    <div className={`senhas ${className}`}>
      <input {...props} ref={inputRef} type={verSenha ? 'text' : 'password'} />
      <button type="button" className="divSenhas" onClick={() => setVerSenha(v => !v)}
              aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={verSenha}>
        <img className="LCEImg" src={verSenha ? desverSenha : abrirSenha} alt="" />
      </button>
    </div>
  )
}