import { Link } from 'react-router-dom'
import Logo from '../../assets/keyskeepsafe-logo.png'
import Gerador from '../../assets/copiar-e-colar.png'
import Cofre from '../../assets/password.png'
import Historico from '../../assets/relogio.png'
import Footer from '../../components/Footer/Footer.jsx'
import './Apresentation.css'

const RECURSOS = [
    {
        icone: Gerador,
        titulo: 'Gerador de senhas',
        descricao: 'Escolha o tamanho e os tipos de caracteres para gerar uma senha.'
    },
    {
        icone: Cofre,
        titulo: 'Cofre de senhas',
        descricao: 'Salve cada senha com uma descrição e confirme sua senha de acesso para abrir o cofre.'
    },
    {
        icone: Historico,
        titulo: 'Histórico de atividades',
        descricao: 'Consulte tentativas de login e alterações feitas na sua conta.'
    }
]

const EXEMPLOS_DE_SENHAS = ['E-mail pessoal', 'Conta do trabalho', 'Wi-Fi de casa']

const PASSOS = [
    {
        titulo: 'Crie sua conta',
        descricao: 'Cadastre-se com seu nome, e-mail e senha de acesso.'
    },
    {
        titulo: 'Salve sua primeira senha',
        descricao: 'Gere uma nova senha ou adicione uma que você já usa com uma descrição.'
    },
    {
        titulo: 'Acesse seu cofre',
        descricao: 'Confirme a senha da sua conta para consultar as senhas salvas.'
    }
]

function Apresentation() {
    return (
        <div className="apresentation">
            <header className="apresentation-header">
                <div className="apresentation-container apresentation-header-content">
                    <div className="apresentation-logo">
                        <img src={Logo} alt="" width="42" height="42" />
                        <span>KeysKeepSafe</span>
                    </div>
                    <nav aria-label="Acesso à conta">
                        <Link className="ap-link ap-link-outline" to="/login">Entrar</Link>
                    </nav>
                </div>
            </header>

            <main className="apresentation-container">
                <section className="apresentation-hero" aria-labelledby="ap-hero-title">
                    <div className="ap-hero-copy">
                        <h1 id="ap-hero-title">Suas senhas <span>em um só cofre.</span></h1>
                        <p>Gere novas senhas, organize as que você já usa e acompanhe as atividades da sua conta.</p>
                        <div className="ap-hero-actions">
                            <Link className="ap-link ap-link-primary" to="/login" state={{ tela: 'cadastro' }}>
                                Criar conta <span aria-hidden="true">→</span>
                            </Link>
                            <a className="ap-link ap-link-secondary" href="#recursos">Ver recursos</a>
                        </div>
                    </div>

                    <div className="ap-vault-stage">
                        <figure className="ap-vault">
                            <figcaption className="ap-vault-caption">
                                <span className="ap-icon"><img src={Cofre} alt="" /></span>
                                Prévia do cofre
                            </figcaption>
                            <ul className="ap-vault-list">
                                {EXEMPLOS_DE_SENHAS.map((descricao) => (
                                    <li key={descricao}>
                                        <span>{descricao}</span>
                                        <span className="ap-vault-masked" aria-hidden="true">••••••••</span>
                                    </li>
                                ))}
                            </ul>
                        </figure>
                    </div>
                </section>

                <section className="apresentation-recursos" id="recursos" aria-labelledby="ap-recursos-title">
                    <h2 id="ap-recursos-title">O que você pode fazer</h2>
                    <div className="ap-cards">
                        {RECURSOS.map(({ icone, titulo, descricao }) => (
                            <article key={titulo} className="ap-card">
                                <span className="ap-icon"><img src={icone} alt="" /></span>
                                <div>
                                    <h3>{titulo}</h3>
                                    <p>{descricao}</p>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                <section className="apresentation-passos" aria-labelledby="ap-passos-title">
                    <h2 id="ap-passos-title">Como funciona</h2>
                    <ol className="ap-steps">
                        {PASSOS.map(({ titulo, descricao }) => (
                            <li key={titulo}>
                                <h3>{titulo}</h3>
                                <p>{descricao}</p>
                            </li>
                        ))}
                    </ol>
                </section>
            </main>
            <Footer />
        </div>
    )
}

export default Apresentation
