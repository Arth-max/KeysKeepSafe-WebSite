export default function Msg({ msg }) {
    if (!msg) return null
    return <p className={`msg msg-${msg.tipo}`} role={msg.tipo === 'erro' ? 'alert' : 'status'}>
        {msg.texto}
    </p>
}