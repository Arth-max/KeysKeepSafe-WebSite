//importação de hooks e estilos
import { useId, useEffect, useRef } from 'react'
import './Modal.css'

//Pilha de modais abertos
const pilha = []

//Função para criar um modal
export default function Modal({ titulo, onClose, className = '', fecharFora = true, children }) {
    const id = useId()
    const dialogRef = useRef(null)
    const onCloseRef = useRef(onClose)
    
    useEffect(() => { onCloseRef.current = onClose })

   useEffect(() => {
        const anterior = document.activeElement
        pilha.push(id)

        const onKey = (e) => { if (e.key === 'Escape' && pilha[pilha.length - 1] === id) onCloseRef.current()}
        document.addEventListener('keydown', onKey)
        dialogRef.current?.querySelector('input, textarea, select, button')?.focus()

        return () => {
            document.removeEventListener('keydown', onKey)
            pilha.splice(pilha.indexOf(id), 1)
            anterior?.focus?.()   
        }
    }, [id])
    //Modais
    return (
        <div className="overlay" onMouseDown={(e) => {if (fecharFora && e.target === e.currentTarget) onClose()}}>
            <div ref={dialogRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={titulo}>{children}</div>
        </div>
    )
}