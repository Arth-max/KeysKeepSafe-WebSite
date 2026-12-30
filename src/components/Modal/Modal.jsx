//importação de hooks e estilos
import { useId, useEffect, useRef } from 'react'
import './Modal.css'

//Pilha de modais abertos
const pilha = []

//Função para criar um modal
export default function Modal({ titulo, onClose, className = '', fecharFora = true, children }) {
   const id = useId() //Id do modal
   const dialogRef = useRef(null) //Referência de dialogo
   const onCloseRef = useRef(onClose) //Referência de estado (fechar ou não)
    
   useEffect(() => { onCloseRef.current = onClose })

   useEffect(() => {
        const anterior = document.activeElement
        pilha.push(id)

        //Pilha de modais (Ao abrir muitos modais, ao sair de um, aparecerá o anterior aberto, LIFO)
        const onKey = (e) => {
            if (pilha[pilha.length - 1] !== id) return
            if (e.key === 'Escape') {
                e.preventDefault()
                onCloseRef.current()
            }
            if (e.key !== 'Tab') return
            const focaveis = [...dialogRef.current.querySelectorAll('input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not(:disabled), a[href], [tabindex="0"]')]
            const primeiro = focaveis[0]
            const ultimo = focaveis.at(-1)
            if (!primeiro) {
                e.preventDefault()
                return
            }
            if (!dialogRef.current.contains(document.activeElement) ||
                (e.shiftKey && document.activeElement === primeiro) ||
                (!e.shiftKey && document.activeElement === ultimo)) {
                e.preventDefault()
                const destino = e.shiftKey ? ultimo : primeiro
                destino.focus()
            }
        }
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
        <div className="overlay" onMouseDown={(e) => {if (fecharFora && e.target === e.currentTarget && pilha.at(-1) === id) onClose()}}>
            <div ref={dialogRef} className={`modal ${className}`} role="dialog" aria-modal="true" aria-label={titulo}>{children}</div>
        </div>
    )
}
