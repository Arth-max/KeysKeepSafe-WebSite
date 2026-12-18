//Arquivo para transição de tema claro para escuro
import { useEffect, useState } from 'react'

//Constante do tema
const KEY = 'theme'
const claroNoSistema = () => window.matchMedia('(prefers-color-scheme: light)')

function inicial() {
    try {
        const salvo = localStorage.getItem(KEY)
        if (salvo === 'light' || salvo === 'dark') return salvo
    } catch (error) {
        console.warn("Não foi possível carregar o tema")
    }
    return claroNoSistema().matches ? 'light' : 'dark'
}

//Função principal
export default function useTheme() {
    const [tema, setTema] = useState(inicial)

    useEffect(() => { document.documentElement.dataset.theme = tema }, [tema])

    useEffect(() => {
        const m = claroNoSistema()
        const onChange = (e) => { if (!localStorage.getItem(KEY)) setTema(e.matches ? 'light' : 'dark') }
        m.addEventListener('change', onChange)
        return () => m.removeEventListener('change', onChange)
    }, [])

    function alternar() {
        const novo = tema === 'light' ? 'dark' : 'light'
        localStorage.setItem(KEY, novo)
        setTema(novo)
    }

    function usarSistema() {
        localStorage.removeItem(KEY)
        setTema(claroNoSistema().matches ? 'light' : 'dark')
    }
    return { tema, temaClaro: tema === 'light', alternar, usarSistema }
}