import { useState, type FormEvent } from 'react';
import { Icon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import '../styles/login.css';

interface LoginPageProps {
  onLoginSucesso: () => void;
  onVoltar: () => void;
}

export function LoginPage({ onLoginSucesso, onVoltar }: LoginPageProps) {
  const { login } = useAuth();
  const [nada, setNada] = useState("");

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setCarregando(true);

    try {
      await login(email.trim(), senha);
      onLoginSucesso();
    } catch {
      setErro('E-mail ou senha inválidos, ou usuário inativo.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="login-page" aria-label="Tela de login">
      <div className="login-card">
        <div className="login-brand">
          <span className="brand-wave" aria-hidden="true">
            <Icon name="wave" size={18} />
          </span>
          <div>
            <span className="brand-name">Acervo</span>
            <span className="brand-sub">Catálogo Musical</span>
          </div>
        </div>

        <div>
          <h1 className="login-titulo">Entrar na conta</h1>
          <p className="login-subtitulo">
            Acesse suas músicas favoritas, avatares de perfil e recursos do catálogo.
          </p>
        </div>

        <form className="login-form" onSubmit={aoEnviar}>
          <div className="od-field">
            <label htmlFor="loginEmail" className="field-label">
              E-mail
            </label>
            <input
              id="loginEmail"
              type="email"
              className="text-input"
              placeholder="admin@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="od-field">
            <label htmlFor="loginSenha" className="field-label">
              Senha
            </label>
            <input
              id="loginSenha"
              type="password"
              className="text-input"
              placeholder="Sua senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>

          {erro && <p className="login-erro">{erro}</p>}

          <div className="login-acoes">
            <button type="submit" className="btn-primary" disabled={carregando}>
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>
            <button type="button" className="btn-secondary" onClick={onVoltar}>
              Continuar como visitante
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
