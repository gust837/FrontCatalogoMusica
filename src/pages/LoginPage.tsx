import { useEffect, useState, type FormEvent } from 'react';
import { Icon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { usuarioService } from '../services/usuarioService';
import {
  avancarLoteHistoriasPosLogin,
  obterLoteHistoriasAtual,
  type HistoriaMusica,
} from '../data/historiasMusica';
import '../styles/login.css';

interface LoginPageProps {
  onLoginSucesso: () => void;
  onVoltar: () => void;
}

const EMAIL_LEMBRADO_KEY = 'acervo_email_lembrado';
const INTERVALO_ROTACAO_MS = 7000;

export function LoginPage({ onLoginSucesso, onVoltar }: LoginPageProps) {
  const { login } = useAuth();

  const [historias] = useState<HistoriaMusica[]>(() => obterLoteHistoriasAtual());
  const [indiceHistoria, setIndiceHistoria] = useState(0);
  const [pausado, setPausado] = useState(false);

  const [modo, setModo] = useState<'login' | 'cadastro'>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(EMAIL_LEMBRADO_KEY) || '';
    } catch {
      return '';
    }
  });
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [lembrarDeMim, setLembrarDeMim] = useState(() => {
    try {
      return Boolean(localStorage.getItem(EMAIL_LEMBRADO_KEY));
    } catch {
      return false;
    }
  });
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [avisoInfo, setAvisoInfo] = useState('');

  const ehCadastro = modo === 'cadastro';

  function alternarModo(novoModo: 'login' | 'cadastro') {
    setModo(novoModo);
    setErro('');
    setAvisoInfo('');
    setSenha('');
    setConfirmarSenha('');
    setMostrarSenha(false);
    setMostrarConfirmarSenha(false);
  }

  const historiaAtual = historias[indiceHistoria] ?? historias[0];

  useEffect(() => {
    if (historias.length <= 1 || pausado) return;

    const timer = window.setInterval(() => {
      setIndiceHistoria((atual) => (atual + 1) % historias.length);
    }, INTERVALO_ROTACAO_MS);

    return () => window.clearInterval(timer);
  }, [historias.length, pausado]);

  function irParaAnterior() {
    setIndiceHistoria((atual) => (atual - 1 + historias.length) % historias.length);
  }

  function irParaProxima() {
    setIndiceHistoria((atual) => (atual + 1) % historias.length);
  }

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setAvisoInfo('');

    const emailLimpo = email.trim();

    if (ehCadastro) {
      const nomeLimpo = nome.trim();
      if (!nomeLimpo) {
        setErro('Informe seu nome completo.');
        return;
      }
      if (senha.length < 8) {
        setErro('A senha deve ter no mínimo 8 caracteres.');
        return;
      }
      if (senha !== confirmarSenha) {
        setErro('As senhas não coincidem.');
        return;
      }

      setCarregando(true);
      try {
        await usuarioService.cadastrar({
          nome: nomeLimpo,
          email: emailLimpo,
          senha,
        });

        try {
          await login(emailLimpo, senha);
          avancarLoteHistoriasPosLogin();
          onLoginSucesso();
        } catch {
          alternarModo('login');
          setAvisoInfo('Conta criada com sucesso! Agora entre com seu e-mail e senha.');
        }
      } catch (err: unknown) {
        const resposta = (err as { response?: { status?: number; data?: { mensagem?: string; message?: string } | string } })?.response;
        const dados = resposta?.data;
        const msgApi =
          typeof dados === 'string'
            ? dados
            : dados?.mensagem || dados?.message;

        if (resposta?.status === 401 || resposta?.status === 403) {
          setErro(msgApi || 'A API ainda está restringindo o cadastro público. Libere o endpoint de criação de usuário no backend.');
        } else {
          setErro(msgApi || 'Não foi possível criar sua conta. Verifique os dados e tente novamente.');
        }
      } finally {
        setCarregando(false);
      }
      return;
    }

    setCarregando(true);

    try {
      await login(emailLimpo, senha);

      try {
        if (lembrarDeMim) {
          localStorage.setItem(EMAIL_LEMBRADO_KEY, emailLimpo);
        } else {
          localStorage.removeItem(EMAIL_LEMBRADO_KEY);
        }
      } catch {
        // Ignora falhas de storage
      }

      avancarLoteHistoriasPosLogin();
      onLoginSucesso();
    } catch {
      setErro('E-mail ou senha inválidos, ou usuário inativo.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <section className="login-page" aria-label="Tela de login">
      {/* Elementos decorativos de fundo inspirados em pauta musical */}
      <div className="login-bg-decor" aria-hidden="true">
        <div className="login-blob login-blob-top" />
        <div className="login-blob login-blob-bottom" />

        <svg className="login-staff login-staff-top" viewBox="0 0 600 180" fill="none">
          <path d="M0 95 C 160 15, 380 15, 600 72" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 112 C 160 32, 380 32, 600 89" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 129 C 160 49, 380 49, 600 106" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 146 C 160 66, 380 66, 600 123" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 163 C 160 83, 380 83, 600 140" stroke="currentColor" strokeWidth="1.2" />
        </svg>

        <svg className="login-staff login-staff-bottom" viewBox="0 0 600 180" fill="none">
          <path d="M0 28 C 190 48, 360 115, 600 168" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 45 C 190 65, 360 132, 600 185" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 62 C 190 82, 360 149, 600 202" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 79 C 190 99, 360 166, 600 219" stroke="currentColor" strokeWidth="1.2" />
          <path d="M0 96 C 190 116, 360 183, 600 236" stroke="currentColor" strokeWidth="1.2" />
        </svg>

        <span className="login-float-note login-float-note-tr">
          <Icon name="music-note" size={34} />
        </span>
        <span className="login-float-note login-float-note-bl">
          <Icon name="music-note" size={26} />
        </span>
      </div>

      <div className="login-shell">
        {/* Card esquerdo: Histórias e curiosidades musicais rotativas */}
        <article
          className="login-story-card"
          onMouseEnter={() => setPausado(true)}
          onMouseLeave={() => setPausado(false)}
          aria-live="polite"
        >
          <span className="login-story-watermark" aria-hidden="true">
            <Icon name="music-note" size={118} />
          </span>

          <div key={historiaAtual.id} className="login-story-content">
            <span className="login-story-badge">
              <Icon name="music-note" size={14} />
              <span>{historiaAtual.categoria}</span>
            </span>

            <h2 className="login-story-title">{historiaAtual.titulo}</h2>

            <p className="login-story-summary">{historiaAtual.resumo}</p>

            <div className="login-story-meta">
              <span className="login-story-meta-item">
                <Icon name="calendar" size={15} />
                <span>{historiaAtual.ano}</span>
              </span>
              <span className="login-story-meta-sep" aria-hidden="true" />
              <span className="login-story-meta-item">
                <Icon name="tag" size={15} />
                <span>{historiaAtual.genero}</span>
              </span>
            </div>
          </div>

          {historias.length > 1 && (
            <div className="login-story-footer">
              <div className="login-story-controls" aria-label="Navegar entre histórias">
                <button
                  type="button"
                  className="login-story-nav-btn"
                  onClick={irParaAnterior}
                  aria-label="História anterior"
                >
                  <Icon name="chevron-left" size={14} />
                </button>

                <div className="login-story-dots" role="tablist" aria-label="Selecionar história">
                  {historias.map((historia, idx) => (
                    <button
                      key={historia.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === indiceHistoria}
                      aria-label={`Ver história ${idx + 1}: ${historia.titulo}`}
                      className={`login-story-dot${idx === indiceHistoria ? ' is-active' : ''}`}
                      onClick={() => setIndiceHistoria(idx)}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  className="login-story-nav-btn"
                  onClick={irParaProxima}
                  aria-label="Próxima história"
                >
                  <Icon name="chevron-right" size={14} />
                </button>
              </div>
            </div>
          )}
        </article>

        {/* Card direito: Formulário de login e cadastro */}
        <div className="login-card">
          <div className="login-header">
            <span className="login-brand-wordmark">Acervo</span>
            <h1 className="login-titulo">{ehCadastro ? 'Crie sua conta' : 'Bem-vindo de volta'}</h1>
            <p className="login-subtitulo">
              {ehCadastro
                ? 'Cadastre-se para favoritar músicas e personalizar seu perfil no Acervo.'
                : 'Entre na sua conta para explorar um mundo de músicas e histórias.'}
            </p>
          </div>

          <form className="login-form" onSubmit={aoEnviar}>
            {ehCadastro && (
              <div className="login-input-wrap">
                <span className="login-input-icon" aria-hidden="true">
                  <Icon name="perfil" size={17} />
                </span>
                <label htmlFor="cadastroNome" className="sr-only">
                  Nome completo
                </label>
                <input
                  id="cadastroNome"
                  type="text"
                  className="login-input"
                  placeholder="Nome completo"
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Icon name="perfil" size={17} />
              </span>
              <label htmlFor="loginEmail" className="sr-only">
                E-mail
              </label>
              <input
                id="loginEmail"
                type="email"
                className="login-input"
                placeholder={ehCadastro ? 'E-mail' : 'Usuário (e-mail)'}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="login-input-wrap">
              <span className="login-input-icon" aria-hidden="true">
                <Icon name="lock" size={17} />
              </span>
              <label htmlFor="loginSenha" className="sr-only">
                Senha
              </label>
              <input
                id="loginSenha"
                type={mostrarSenha ? 'text' : 'password'}
                className="login-input login-input-password"
                placeholder={ehCadastro ? 'Senha (mín. 8 caracteres)' : 'Senha'}
                autoComplete={ehCadastro ? 'new-password' : 'current-password'}
                minLength={ehCadastro ? 8 : undefined}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setMostrarSenha((atual) => !atual)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                <Icon name={mostrarSenha ? 'eye' : 'eye-off'} size={17} />
              </button>
            </div>

            {ehCadastro && (
              <div className="login-input-wrap">
                <span className="login-input-icon" aria-hidden="true">
                  <Icon name="lock" size={17} />
                </span>
                <label htmlFor="cadastroConfirmarSenha" className="sr-only">
                  Confirmar senha
                </label>
                <input
                  id="cadastroConfirmarSenha"
                  type={mostrarConfirmarSenha ? 'text' : 'password'}
                  className="login-input login-input-password"
                  placeholder="Confirmar senha"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setMostrarConfirmarSenha((atual) => !atual)}
                  aria-label={mostrarConfirmarSenha ? 'Ocultar confirmação de senha' : 'Mostrar confirmação de senha'}
                >
                  <Icon name={mostrarConfirmarSenha ? 'eye' : 'eye-off'} size={17} />
                </button>
              </div>
            )}

            {!ehCadastro && (
              <div className="login-options-row">
                <label className="login-remember">
                  <input
                    type="checkbox"
                    checked={lembrarDeMim}
                    onChange={(e) => setLembrarDeMim(e.target.checked)}
                  />
                  <span>Lembrar de mim</span>
                </label>

                <button
                  type="button"
                  className="login-inline-link"
                  onClick={() =>
                    setAvisoInfo(
                      'Para redefinir sua senha, solicite a atualização ao administrador do Acervo.'
                    )
                  }
                >
                  Esqueceu a senha?
                </button>
              </div>
            )}

            {erro && <p className="login-erro" role="alert">{erro}</p>}
            {avisoInfo && <p className="login-info" role="status">{avisoInfo}</p>}

            <div className="login-acoes">
              <button type="submit" className="login-submit-btn" disabled={carregando}>
                <Icon name={ehCadastro ? 'plus' : 'login'} size={17} />
                <span>
                  {ehCadastro
                    ? carregando
                      ? 'Criando conta...'
                      : 'Criar conta'
                    : carregando
                      ? 'Entrando...'
                      : 'Entrar'}
                </span>
              </button>

              <div className="login-divider" aria-hidden="true">
                <span>ou</span>
              </div>

              <button type="button" className="login-guest-btn" onClick={onVoltar}>
                Continuar como visitante
              </button>
            </div>
          </form>

          <p className="login-footer-text">
            {ehCadastro ? 'Já tem uma conta?' : 'Ainda não tem conta?'}{' '}
            <button
              type="button"
              className="login-inline-link"
              onClick={() => alternarModo(ehCadastro ? 'login' : 'cadastro')}
            >
              {ehCadastro ? 'Entrar' : 'Criar conta'}
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}