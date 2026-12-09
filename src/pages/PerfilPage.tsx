import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { useCatalogo } from '../contexts/CatalogoContext';
import { usePlayer } from '../contexts/PlayerContext';
import { resolverFotoUrl } from '../services/api';
import { favoritoService } from '../services/favoritoService';
import { usuarioService } from '../services/usuarioService';
import type { Musica } from '../types/musica';
import type { AvatarCategoria } from '../types/usuario';
import { formatarDuracaoMs, obterIniciais } from '../utils/formatadores';
import '../styles/home.css';
import '../styles/perfil.css';

interface PerfilPageProps {
  onAbrirMusica: (musicaId: number) => void;
  onNotificar: (msg: string) => void;
}

type AbaPerfil = 'resumo' | 'avatares' | 'conta';

const CAPA_FALLBACK = 'https://placehold.co/200x200/E8EFF7/1D4ED8?text=♪';

function formatarDataCadastro(dataIso?: string): string {
  if (!dataIso) return '—';
  const d = new Date(dataIso);
  if (Number.isNaN(d.getTime())) return dataIso;
  return d.toLocaleDateString('pt-BR');
}

export function PerfilPage({ onAbrirMusica, onNotificar }: PerfilPageProps) {
  const navigate = useNavigate();
  const { usuario, logout, ehFavorita, alternarFavorito, atualizarFotoLocal, recarregarPerfil } =
    useAuth();
  const { musicas, setSomenteFavoritas, setArtistaFiltro, setMusicaAbertaId } = useCatalogo();
  const { musicaAtual, tocando, recentesIds, selecionarMusica } = usePlayer();

  const [aba, setAba] = useState<AbaPerfil>('resumo');
  const [favoritas, setFavoritas] = useState<Musica[]>([]);
  const [categoriaAvatares, setCategoriaAvatares] = useState<AvatarCategoria[]>([]);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  // Pré-visualização antes de aplicar (avatar da galeria ou arquivo local)
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [arquivoPreview, setArquivoPreview] = useState<File | null>(null);
  const [arquivoPreviewBlobUrl, setArquivoPreviewBlobUrl] = useState<string | null>(null);

  const [nomeEditado, setNomeEditado] = useState<string | null>(null);
  const [emailEditado, setEmailEditado] = useState<string | null>(null);
  const [salvandoDados, setSalvandoDados] = useState(false);
  const [erroDados, setErroDados] = useState<string | null>(null);

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  const usuarioId = usuario?.id;
  const nome = nomeEditado ?? usuario?.nome ?? '';
  const email = emailEditado ?? usuario?.email ?? '';

  useEffect(() => {
    if (!usuarioId) return;

    favoritoService.listar().then(setFavoritas).catch(() => {});
    usuarioService.listarAvatares().then(setCategoriaAvatares).catch(() => {});
  }, [usuarioId]);

  useEffect(() => {
    if (!usuarioId || aba !== 'avatares') return;
    usuarioService.listarAvatares().then(setCategoriaAvatares).catch(() => {});
  }, [usuarioId, aba]);

  useEffect(() => {
    return () => {
      if (arquivoPreviewBlobUrl) URL.revokeObjectURL(arquivoPreviewBlobUrl);
    };
  }, [arquivoPreviewBlobUrl]);

  if (!usuario) {
    return (
      <section className="section-block">
        <div className="profile-hero">
          <div className="profile-hero-top">
            <div className="profile-identity">
              <div className="profile-avatar-lg" aria-hidden="true">
                ?
              </div>
              <div className="od-stack" style={{ '--od-gap': '6px' } as CSSProperties}>
                <h1 className="profile-display-name">Modo Visitante</h1>
                <p className="profile-bio">
                  Entre na sua conta para personalizar seu perfil, gerenciar dados de acesso e
                  acompanhar suas músicas favoritas.
                </p>
              </div>
            </div>
            <div className="od-cluster">
              <button type="button" className="btn-primary" onClick={() => navigate('/login')}>
                <Icon name="login" size={15} />
                <span>Ir para a tela de login</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const fotoPerfilUrl = resolverFotoUrl(usuario.fotoUrl);
  const temPreviewPendente = Boolean(arquivoPreview || avatarPreviewUrl);
  const fotoPreviewAtual =
    arquivoPreviewBlobUrl ||
    (avatarPreviewUrl ? resolverFotoUrl(avatarPreviewUrl) ?? avatarPreviewUrl : null) ||
    fotoPerfilUrl;

  // Distribuição das favoritas por gênero (Perfil Musical)
  const contagemGeneros = new Map<string, number>();
  for (const m of favoritas) {
    for (const g of m.generos) {
      contagemGeneros.set(g.nome, (contagemGeneros.get(g.nome) ?? 0) + 1);
    }
  }
  const perfilMusical = Array.from(contagemGeneros.entries()).sort((a, b) => b[1] - a[1]);

  // Ouvidas recentemente (da sessão/localStorage cruzado com o catálogo)
  const ouvidasRecentemente = recentesIds
    .map((id) => musicas.find((m) => m.id === id))
    .filter((m): m is Musica => Boolean(m))
    .slice(0, 8);

  async function clicarFavorito(musica: Musica) {
    try {
      const res = await alternarFavorito(musica.id);
      if (res === 'removido') {
        setFavoritas((lista) => lista.filter((m) => m.id !== musica.id));
        onNotificar(`"${musica.titulo}" removida das favoritas.`);
      } else if (res === 'adicionado') {
        setFavoritas((lista) =>
          lista.some((m) => m.id === musica.id) ? lista : [musica, ...lista]
        );
        onNotificar(`"${musica.titulo}" adicionada às favoritas.`);
      }
    } catch {
      onNotificar('Não foi possível atualizar seus favoritos agora.');
    }
  }

  function limparPreview() {
    if (arquivoPreviewBlobUrl) URL.revokeObjectURL(arquivoPreviewBlobUrl);
    setArquivoPreview(null);
    setArquivoPreviewBlobUrl(null);
    setAvatarPreviewUrl(null);
  }

  function preVisualizarAvatar(urlAvatar: string) {
    if (arquivoPreviewBlobUrl) URL.revokeObjectURL(arquivoPreviewBlobUrl);
    setArquivoPreview(null);
    setArquivoPreviewBlobUrl(null);
    setAvatarPreviewUrl(urlAvatar);
  }

  function aoEscolherArquivoFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

    if (arquivoPreviewBlobUrl) URL.revokeObjectURL(arquivoPreviewBlobUrl);
    setAvatarPreviewUrl(null);
    setArquivoPreview(arquivo);
    setArquivoPreviewBlobUrl(URL.createObjectURL(arquivo));
    e.target.value = '';
  }

  async function confirmarFotoPreview() {
    setEnviandoFoto(true);
    try {
      if (arquivoPreview) {
        const novaUrl = await usuarioService.uploadFotoPerfil(arquivoPreview);
        atualizarFotoLocal(novaUrl);
        limparPreview();
        onNotificar('Foto de perfil enviada com sucesso!');
      } else if (avatarPreviewUrl) {
        const novaUrl = await usuarioService.selecionarAvatar(avatarPreviewUrl);
        atualizarFotoLocal(novaUrl);
        limparPreview();
        onNotificar('Avatar de perfil atualizado!');
      }
    } catch {
      onNotificar('Erro ao salvar imagem. Use JPG, PNG ou WEBP (máx. 5MB).');
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function removerFoto() {
    setEnviandoFoto(true);
    try {
      await usuarioService.removerFotoPerfil();
      atualizarFotoLocal(null);
      limparPreview();
      onNotificar('Foto de perfil removida.');
    } catch {
      onNotificar('Não foi possível remover a foto de perfil.');
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function salvarDadosPessoais(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !email.trim() || !email.includes('@')) {
      setErroDados('Informe um nome válido e um e-mail com formato correto.');
      return;
    }

    setErroDados(null);
    setSalvandoDados(true);
    try {
      await usuarioService.atualizarMeuPerfil({
        nome: nome.trim(),
        email: email.trim(),
      });
      await recarregarPerfil();
      setNomeEditado(null);
      setEmailEditado(null);
      onNotificar('Dados do perfil atualizados!');
    } catch {
      setErroDados('Não foi possível salvar. Verifique se o e-mail já está em uso.');
    } finally {
      setSalvandoDados(false);
    }
  }

  async function atualizarSenha(e: FormEvent) {
    e.preventDefault();
    if (!usuario) return;
    if (novaSenha.trim().length < 8) {
      setErroSenha('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErroSenha('A confirmação não coincide com a nova senha.');
      return;
    }

    setErroSenha(null);
    setSalvandoSenha(true);
    try {
      await usuarioService.atualizarMeuPerfil({
        nome: usuario.nome,
        email: usuario.email,
        senha: novaSenha.trim(),
      });
      setNovaSenha('');
      setConfirmarSenha('');
      onNotificar('Senha atualizada com sucesso!');
    } catch {
      setErroSenha('Não foi possível atualizar a senha agora.');
    } finally {
      setSalvandoSenha(false);
    }
  }

  function verFavoritasNoCatalogo() {
    setMusicaAbertaId(null);
    setArtistaFiltro(null);
    setSomenteFavoritas(true);
    navigate('/catalogo');
  }

  function sairDaConta() {
    logout();
    onNotificar('Você saiu da sua conta.');
    navigate('/login');
  }

  return (
    <section className="section-block">
      {/* HERO DO PERFIL */}
      <div className="profile-hero">
        <div className="profile-hero-top">
          <div className="profile-identity">
            <div className="profile-avatar-lg">
              {fotoPerfilUrl ? (
                <img src={fotoPerfilUrl} alt={usuario.nome} className="profile-avatar-img" />
              ) : (
                obterIniciais(usuario.nome)
              )}
            </div>

            <div className="od-stack" style={{ '--od-gap': '4px', minWidth: 0 } as CSSProperties}>
              <h1 className="profile-display-name od-truncate">{usuario.nome}</h1>
              <p className="profile-bio">
                {usuario.email} · <strong>{usuario.perfil}</strong> · Membro desde{' '}
                {formatarDataCadastro(usuario.criadoEm)}
              </p>
            </div>
          </div>

          <div className="od-cluster">
            <button type="button" className="btn-danger" onClick={sairDaConta}>
              <Icon name="logout" size={14} />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </div>

      {/* ABAS INTERNAS */}
      <div className="admin-tabs" role="tablist" aria-label="Seções do perfil">
        <button
          type="button"
          className="admin-tab-btn"
          role="tab"
          aria-selected={aba === 'resumo'}
          onClick={() => setAba('resumo')}
        >
          Visão Geral
        </button>
        <button
          type="button"
          className="admin-tab-btn"
          role="tab"
          aria-selected={aba === 'avatares'}
          onClick={() => setAba('avatares')}
        >
          Foto &amp; Avatares
        </button>
        <button
          type="button"
          className="admin-tab-btn"
          role="tab"
          aria-selected={aba === 'conta'}
          onClick={() => setAba('conta')}
        >
          Dados &amp; Segurança
        </button>
      </div>

      {/* ABA 1: VISÃO GERAL (2 COLUNAS — FAVORITAS + PERFIL MUSICAL | OUVIDAS RECENTEMENTE) */}
      {aba === 'resumo' && (
        <div className="profile-two-col">
          <div className="od-stack" style={{ '--od-gap': '20px' } as CSSProperties}>
            <div className="panel-surface">
              <div className="section-bar">
                <div>
                  <h2 className="section-heading">Suas Favoritas ({favoritas.length})</h2>
                  <p className="section-subtitle">
                    Obras salvas para consulta rápida de ficha técnica e letra sincronizada.
                  </p>
                </div>
                {favoritas.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: 34, padding: '5px 12px', fontSize: '0.78rem' }}
                    onClick={verFavoritasNoCatalogo}
                  >
                    Ver no catálogo
                  </button>
                )}
              </div>

              {favoritas.length === 0 ? (
                <div className="empty-state">
                  <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    Você ainda não favoritou nenhuma obra.
                  </p>
                  <p style={{ fontSize: '0.88rem' }}>
                    Toque no coração em qualquer música para montar sua seleção pessoal.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => navigate('/catalogo')}
                  >
                    Explorar catálogo
                  </button>
                </div>
              ) : (
                <div className="profile-fav-grid">
                  {favoritas.map((m) => {
                    const tocandoEsta = musicaAtual?.id === m.id && tocando;
                    return (
                      <div key={m.id} className="profile-fav-card">
                        <button
                          type="button"
                          className="profile-fav-cover"
                          aria-label={`Abrir dossiê de ${m.titulo}`}
                          onClick={() => onAbrirMusica(m.id)}
                        >
                          <img
                            className="od-media od-media-cover"
                            src={m.albumCapaUrl || CAPA_FALLBACK}
                            alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                          />
                        </button>

                        <button
                          type="button"
                          className="od-field od-fill"
                          style={{ textAlign: 'left' }}
                          onClick={() => onAbrirMusica(m.id)}
                        >
                          <strong
                            className="od-truncate"
                            style={{
                              fontFamily: 'var(--font-display)',
                              fontSize: '0.9rem',
                              color: 'var(--text-main)',
                            }}
                          >
                            {m.titulo}
                          </strong>
                          <span
                            className="od-truncate"
                            style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}
                          >
                            {m.artistas.join(', ')}
                          </span>
                        </button>

                        <div className="od-row" style={{ '--od-gap': '4px' } as CSSProperties}>
                          <button
                            type="button"
                            className="card-tiny-btn"
                            aria-label={`${tocandoEsta ? 'Pausar' : 'Tocar'} ${m.titulo}`}
                            onClick={() => selecionarMusica(m, true)}
                          >
                            <Icon name={tocandoEsta ? 'pause' : 'play'} size={13} />
                          </button>
                          <button
                            type="button"
                            className="card-tiny-btn"
                            aria-pressed={true}
                            aria-label={`Remover ${m.titulo} dos favoritos`}
                            onClick={() => clicarFavorito(m)}
                          >
                            <Icon name="heart-fill" size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="panel-surface">
              <div>
                <h2 className="section-heading">Perfil Musical</h2>
                <p className="section-subtitle">
                  Distribuição das suas obras favoritas por gênero.
                </p>
              </div>

              {perfilMusical.length === 0 ? (
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  Favorite algumas faixas para ver seus gêneros predominantes aqui.
                </p>
              ) : (
                <div className="profile-genre-bar">
                  {perfilMusical.map(([nomeGenero, qtd]) => {
                    const pct = Math.round((qtd / Math.max(1, favoritas.length)) * 100);
                    return (
                      <div key={nomeGenero} className="profile-genre-row">
                        <span className="profile-genre-head">
                          <strong
                            style={{
                              fontFamily: 'var(--font-display)',
                              fontSize: '0.86rem',
                              color: 'var(--text-main)',
                            }}
                          >
                            {nomeGenero}
                          </strong>
                          <span className="mono-tag">
                            {qtd} {qtd === 1 ? 'obra' : 'obras'} · {pct}%
                          </span>
                        </span>
                        <span className="profile-genre-track">
                          <span
                            className="profile-genre-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="panel-surface">
            <div>
              <h2 className="section-heading">Ouvidas recentemente</h2>
              <p className="section-subtitle">
                Últimas faixas consultadas ou reproduzidas nesta sessão.
              </p>
            </div>

            {ouvidasRecentemente.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontSize: '0.88rem' }}>
                  Nenhuma faixa reproduzida ainda. Dê play em qualquer música do acervo!
                </p>
              </div>
            ) : (
              <div className="profile-recent-list">
                {ouvidasRecentemente.map((m) => {
                  const tocandoEsta = musicaAtual?.id === m.id && tocando;
                  const fav = ehFavorita(m.id);
                  return (
                    <div key={m.id} className="profile-recent-card">
                      <button
                        type="button"
                        className="profile-recent-cover"
                        aria-label={`Abrir dossiê de ${m.titulo}`}
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        <img
                          className="od-media od-media-cover"
                          src={m.albumCapaUrl || CAPA_FALLBACK}
                          alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                        />
                      </button>

                      <button
                        type="button"
                        className="od-field od-fill"
                        style={{ textAlign: 'left', gap: 3 }}
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        <strong className="profile-recent-title od-truncate">{m.titulo}</strong>
                        <span className="profile-recent-sub od-truncate">
                          {m.artistas.join(', ')}
                          {m.albumTitulo ? ` · ${m.albumTitulo}` : ''}
                        </span>
                      </button>

                      <div className="profile-recent-actions">
                        <span className="mono-tag od-nowrap">
                          {formatarDuracaoMs(m.duracaoMs)}
                        </span>
                        <button
                          type="button"
                          className="profile-recent-btn"
                          aria-pressed={fav}
                          aria-label={`${fav ? 'Remover favorita' : 'Favoritar'} ${m.titulo}`}
                          onClick={() => clicarFavorito(m)}
                        >
                          <Icon name={fav ? 'heart-fill' : 'heart'} size={15} />
                        </button>
                        <button
                          type="button"
                          className="profile-recent-btn"
                          aria-label={`${tocandoEsta ? 'Pausar' : 'Tocar'} ${m.titulo}`}
                          onClick={() => selecionarMusica(m, true)}
                        >
                          <Icon name={tocandoEsta ? 'pause' : 'play'} size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: FOTO & AVATARES (COM PRÉ-VISUALIZAÇÃO AO VIVO) */}
      {aba === 'avatares' && (
        <section className="panel-surface">
          <div className="perfil-preview-card">
            <div className="perfil-preview-identidade">
              <div className="perfil-preview-avatar">
                {fotoPreviewAtual ? (
                  <img src={fotoPreviewAtual} alt="Pré-visualização do avatar" className="profile-avatar-img" />
                ) : (
                  obterIniciais(usuario.nome)
                )}
              </div>

              <div className="od-stack" style={{ '--od-gap': '4px' } as CSSProperties}>
                <span className="perfil-preview-kicker">
                  {temPreviewPendente ? 'Pré-visualização (não salva)' : 'Foto atual do perfil'}
                </span>
                <strong className="perfil-preview-nome">{usuario.nome}</strong>
                <p className="section-subtitle">
                  Clique em qualquer artista abaixo ou envie uma imagem do computador para visualizar antes de aplicar.
                </p>
              </div>
            </div>

            <div className="od-cluster">
              {temPreviewPendente ? (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={enviandoFoto}
                    onClick={confirmarFotoPreview}
                  >
                    {enviandoFoto ? 'Aplicando...' : 'Aplicar foto'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={enviandoFoto}
                    onClick={limparPreview}
                  >
                    Cancelar
                  </button>
                </>
              ) : (
                <>
                  <label className="btn-primary perfil-upload-label">
                    <Icon name="upload" size={15} />
                    <span>Enviar do computador</span>
                    <input
                      type="file"
                      accept=".jpg, .jpeg, .png, .webp"
                      hidden
                      disabled={enviandoFoto}
                      onChange={aoEscolherArquivoFoto}
                    />
                  </label>

                  {usuario.fotoUrl && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={enviandoFoto}
                      onClick={removerFoto}
                    >
                      Remover foto
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {categoriaAvatares.length === 0 ? (
            <p className="section-subtitle">Nenhum avatar disponível na galeria no momento.</p>
          ) : (
            categoriaAvatares.map((grupo) => (
              <div key={grupo.categoria} className="perfil-categoria-bloco">
                <h3 className="perfil-categoria-titulo">{grupo.categoria}</h3>
                <div className="perfil-avatares-grid">
                  {grupo.avatares.map((av) => {
                    const selecionado = avatarPreviewUrl
                      ? avatarPreviewUrl === av.url
                      : !arquivoPreview && usuario.fotoUrl === av.url;
                    const src = resolverFotoUrl(av.url) ?? av.url;

                    return (
                      <button
                        key={`${grupo.categoria}-${av.url}`}
                        type="button"
                        className={`perfil-avatar-opcao ${selecionado ? 'is-ativo' : ''}`}
                        disabled={enviandoFoto}
                        onClick={() => preVisualizarAvatar(av.url)}
                      >
                        <img src={src} alt={av.nome} className="perfil-avatar-thumb" loading="lazy" />
                        <span className="perfil-avatar-nome od-truncate">{av.nome}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* ABA 3: DADOS & SEGURANÇA (2 COLUNAS — INFORMAÇÕES PESSOAIS | SENHA + SESSÃO) */}
      {aba === 'conta' && (
        <div className="profile-two-col">
          <form className="panel-surface" onSubmit={salvarDadosPessoais}>
            <div>
              <h2 className="section-heading">Informações Pessoais</h2>
              <p className="section-subtitle">
                Atualize como seu perfil aparece no Acervo. Papel e status seguem protegidos pela
                API.
              </p>
            </div>

            <div className="form-grid">
              <div className="od-field">
                <label htmlFor="profileNameInput" className="field-label">
                  Nome completo *
                </label>
                <input
                  id="profileNameInput"
                  type="text"
                  className="text-input"
                  value={nome}
                  onChange={(e) => setNomeEditado(e.target.value)}
                  required
                />
              </div>

              <div className="od-field">
                <label htmlFor="profileEmailInput" className="field-label">
                  E-mail *
                </label>
                <input
                  id="profileEmailInput"
                  type="email"
                  className="text-input"
                  value={email}
                  onChange={(e) => setEmailEditado(e.target.value)}
                  required
                />
              </div>

              <div className="od-field">
                <label htmlFor="profileRoleReadonly" className="field-label">
                  Papel na conta (protegido)
                </label>
                <input
                  id="profileRoleReadonly"
                  type="text"
                  className="text-input"
                  value={`${usuario.perfil} · Ativo`}
                  disabled
                  style={{ opacity: 0.68, cursor: 'not-allowed' }}
                />
              </div>
            </div>

            {erroDados && <p className="field-error">{erroDados}</p>}

            <div className="section-bar">
              <span className="section-subtitle">
                Cadastro criado em {formatarDataCadastro(usuario.criadoEm)}.
              </span>
              <button type="submit" className="btn-primary" disabled={salvandoDados}>
                {salvandoDados ? 'Salvando...' : 'Salvar dados do perfil'}
              </button>
            </div>
          </form>

          <div className="od-stack" style={{ '--od-gap': '18px' } as CSSProperties}>
            <form className="panel-surface" onSubmit={atualizarSenha}>
              <div>
                <h2 className="section-heading">Alterar Senha</h2>
                <p className="section-subtitle">
                  Mantenha sua conta protegida com uma senha de no mínimo 8 caracteres.
                </p>
              </div>

              <div className="od-field">
                <label htmlFor="pwdNewInput" className="field-label">
                  Nova senha *
                </label>
                <input
                  id="pwdNewInput"
                  type="password"
                  className="text-input"
                  placeholder="Mínimo de 8 caracteres"
                  autoComplete="new-password"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  required
                />
              </div>

              <div className="od-field">
                <label htmlFor="pwdConfirmInput" className="field-label">
                  Confirmar nova senha *
                </label>
                <input
                  id="pwdConfirmInput"
                  type="password"
                  className="text-input"
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  required
                />
              </div>

              {erroSenha && <p className="field-error">{erroSenha}</p>}

              <div className="od-row" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn-secondary" disabled={salvandoSenha}>
                  <span>{salvandoSenha ? 'Atualizando...' : 'Atualizar senha'}</span>
                </button>
              </div>
            </form>

            <div className="panel-surface">
              <h2 className="section-heading">Sessão &amp; Acesso</h2>
              <div className="session-info-box">
                <div className="od-field">
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem' }}>
                    Sessão ativa neste navegador
                  </strong>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Autenticado como {usuario.email} ({usuario.perfil}).
                  </span>
                </div>
                <button type="button" className="btn-danger" onClick={sairDaConta}>
                  Sair da conta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
