import { useEffect, useState, type CSSProperties } from 'react';
import { Icon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer } from '../contexts/PlayerContext';
import type { Genero, Musica } from '../types/musica';
import { formatarDataAlbum, formatarDuracaoMs } from '../utils/formatadores';
import '../styles/home.css';
import '../styles/catalogo.css';

interface CatalogoPageProps {
  musicas: Musica[];
  generos: Genero[];
  buscaGlobal: string;
  somenteFavoritas: boolean;
  artistaFiltro: string | null;
  musicaInicialId: number | null;
  onSelecionarMusicaId: (id: number | null) => void;
  onLimparFiltrosGlobais: () => void;
  onNotificar: (msg: string) => void;
  onPedirLogin: () => void;
}

type OrdenacaoCatalogo = 'recente' | 'titulo' | 'ano';

const ITENS_POR_PAGINA = 10;
const CAPA_FALLBACK = 'https://placehold.co/600x600/E8EFF7/1D4ED8?text=Acervo';

export function CatalogoPage({
  musicas,
  generos,
  buscaGlobal,
  somenteFavoritas,
  artistaFiltro,
  musicaInicialId,
  onSelecionarMusicaId,
  onLimparFiltrosGlobais,
  onNotificar,
  onPedirLogin,
}: CatalogoPageProps) {
  const { ehFavorita, alternarFavorito } = useAuth();
  const {
    musicaAtual,
    letraAtual,
    carregandoLetra,
    tocando,
    indiceVersoAtivo,
    carregandoTraducao,
    selecionarMusica,
    irParaTempo,
    alternarTraducao,
  } = usePlayer();

  const [generoFiltro, setGeneroFiltro] = useState<string>('Todos');
  const [ordenacao, setOrdenacao] = useState<OrdenacaoCatalogo>('recente');
  const [paginaAtual, setPaginaAtual] = useState<number>(1);
  const [modoLetra, setModoLetra] = useState<'orig' | 'dual'>('orig');

  const musicaDetalhe = musicaInicialId
    ? (musicas.find((m) => m.id === musicaInicialId) ?? null)
    : null;

  // Ao abrir o dossiê de uma música, garante que a letra dela esteja carregada (sem interromper outra música tocando)
  useEffect(() => {
    if (musicaDetalhe && musicaAtual?.id !== musicaDetalhe.id) {
      selecionarMusica(musicaDetalhe, false);
    }
  }, [musicaDetalhe, musicaAtual?.id, selecionarMusica]);

  async function clicarFavorito(musica: Musica) {
    try {
      const res = await alternarFavorito(musica.id);
      if (res === 'nao-logado') {
        onNotificar('Faça login para salvar músicas favoritas.');
        onPedirLogin();
      } else if (res === 'adicionado') {
        onNotificar(`"${musica.titulo}" adicionada às favoritas.`);
      } else {
        onNotificar(`"${musica.titulo}" removida das favoritas.`);
      }
    } catch {
      onNotificar('Não foi possível atualizar seus favoritos agora.');
    }
  }

  async function selecionarModoLetra(novoModo: 'orig' | 'dual') {
    if (novoModo === 'orig') {
      setModoLetra('orig');
      return;
    }
    if (letraAtual?.traducaoPortugues) {
      setModoLetra('dual');
      return;
    }
    const res = await alternarTraducao();
    if (res === 'ok') {
      setModoLetra('dual');
    } else if (res === 'ja-em-portugues') {
      setModoLetra('orig');
      onNotificar('Esta letra já está em português.');
    } else {
      onNotificar('Não foi possível traduzir esta letra no momento.');
    }
  }

  function abrirDossie(id: number) {
    setModoLetra('orig');
    onSelecionarMusicaId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // =========================================================================
  // VISÃO 2: DOSSIÊ COMPLETO (FICHA TÉCNICA, CURIOSIDADES E LETRA SINCRONIZADA)
  // =========================================================================
  if (musicaDetalhe) {
    const favorita = ehFavorita(musicaDetalhe.id);
    const tocandoEsta = musicaAtual?.id === musicaDetalhe.id && tocando;
    const outrasDoAlbum = musicaDetalhe.albumTitulo
      ? musicas.filter(
          (m) => m.albumTitulo === musicaDetalhe.albumTitulo && m.id !== musicaDetalhe.id
        )
      : [];

    const letraDaFaixa = letraAtual?.musicaId === musicaDetalhe.id ? letraAtual : null;
    const linhasTraducao = letraDaFaixa?.traducaoPortugues
      ? letraDaFaixa.traducaoPortugues.split(/\r?\n/)
      : [];
    const modoEfetivo = letraDaFaixa?.traducaoPortugues ? modoLetra : 'orig';

    return (
      <section className="section-block">
        <div className="section-bar">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onSelecionarMusicaId(null)}
          >
            <Icon name="chevron-left" size={15} />
            <span>Voltar ao catálogo</span>
          </button>
        </div>

        <article className="dossier-panel">
          {/* COLUNA ESQUERDA: CAPA + FICHA TÉCNICA + SPOTIFY ID */}
          <div className="od-stack" style={{ '--od-gap': '16px' } as CSSProperties}>
            <div className="dossier-cover-wrap">
              <img
                className="od-media od-media-cover"
                style={{ '--od-ratio': '1 / 1' } as CSSProperties}
                src={musicaDetalhe.albumCapaUrl || CAPA_FALLBACK}
                alt={`Capa de ${musicaDetalhe.albumTitulo ?? musicaDetalhe.titulo}`}
              />
            </div>

            <div className="spec-grid">
              <div className="od-field">
                <span className="spec-label">Lançamento</span>
                <span className="spec-value">
                  {formatarDataAlbum(
                    musicaDetalhe.albumDataLancamento,
                    musicaDetalhe.albumDataPrecisao
                  )}
                </span>
              </div>
              <div className="od-field">
                <span className="spec-label">Duração</span>
                <span className="spec-value">
                  {formatarDuracaoMs(musicaDetalhe.duracaoMs)}
                </span>
              </div>
              <div className="od-field">
                <span className="spec-label">Gênero</span>
                <span className="spec-value">
                  {musicaDetalhe.generos.map((g) => g.nome).join(', ') || 'Não informado'}
                </span>
              </div>
            </div>

            <div className="sub-card" style={{ padding: 14 }}>
              <span className="spec-label">Identificador Spotify</span>
              <span className="mono-tag od-truncate">
                {musicaDetalhe.spotifyId || 'Cadastro manual'}
              </span>
            </div>
          </div>

          {/* COLUNA DIREITA: TÍTULO, AÇÕES, HISTÓRIA E LETRA SINCRONIZADA */}
          <div className="od-stack" style={{ '--od-gap': '20px' } as CSSProperties}>
            <div className="od-stack" style={{ '--od-gap': '6px' } as CSSProperties}>
              <span className="story-kicker">
                Acervo{musicaDetalhe.albumTitulo ? ` · ${musicaDetalhe.albumTitulo}` : ''}
              </span>
              <h1 className="dossier-title">{musicaDetalhe.titulo}</h1>
              <p className="dossier-artist">{musicaDetalhe.artistas.join(', ')}</p>
            </div>

            <div className="od-cluster">
              <button
                type="button"
                className="btn-primary"
                onClick={() => selecionarMusica(musicaDetalhe, true)}
              >
                <Icon name={tocandoEsta ? 'pause' : 'play'} size={15} />
                <span>{tocandoEsta ? 'Pausar faixa' : 'Ouvir faixa'}</span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                aria-pressed={favorita}
                onClick={() => clicarFavorito(musicaDetalhe)}
              >
                <Icon name={favorita ? 'heart-fill' : 'heart'} size={15} />
                <span>{favorita ? 'Favoritada' : 'Favoritar'}</span>
              </button>
            </div>

            <div className="sub-card">
              <h2 className="section-heading" style={{ fontSize: '1rem', color: 'var(--accent-primary)' }}>
                História &amp; Curiosidades
              </h2>
              <p className="story-body">
                {musicaDetalhe.descricao ||
                  'Nenhuma curiosidade cadastrada para esta obra ainda.'}
              </p>

              {outrasDoAlbum.length > 0 && (
                <div
                  className="od-cluster"
                  style={{ paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}
                >
                  <span className="mono-tag">Outras faixas do álbum:</span>
                  {outrasDoAlbum.map((faixa) => (
                    <button
                      key={faixa.id}
                      type="button"
                      className="btn-secondary"
                      style={{ minHeight: 30, padding: '4px 12px', fontSize: '0.78rem' }}
                      onClick={() => abrirDossie(faixa.id)}
                    >
                      {faixa.titulo}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="sub-card">
              <div className="section-bar">
                <h2 className="section-heading" style={{ fontSize: '1rem', color: 'var(--accent-primary)' }}>
                  Letra sincronizada
                </h2>

                {letraDaFaixa &&
                  (letraDaFaixa.letraOriginal || letraDaFaixa.linhasSincronizadas.length > 0) && (
                    <div className="lyrics-tabs" role="tablist" aria-label="Idioma da letra">
                      <button
                        type="button"
                        className="lyric-tab-btn"
                        role="tab"
                        aria-selected={modoEfetivo === 'orig'}
                        disabled={carregandoTraducao}
                        onClick={() => selecionarModoLetra('orig')}
                      >
                        Original
                      </button>
                      <button
                        type="button"
                        className="lyric-tab-btn"
                        role="tab"
                        aria-selected={modoEfetivo === 'dual'}
                        disabled={carregandoTraducao}
                        onClick={() => selecionarModoLetra('dual')}
                      >
                        {carregandoTraducao && modoEfetivo !== 'dual'
                          ? 'Traduzindo...'
                          : 'Bilíngue'}
                      </button>
                    </div>
                  )}
              </div>

              {carregandoLetra ? (
                <p className="catalogo-letra-aviso">Buscando letra sincronizada...</p>
              ) : !letraDaFaixa ||
                (!letraDaFaixa.letraOriginal && letraDaFaixa.linhasSincronizadas.length === 0) ? (
                <div className="empty-state">
                  <strong style={{ fontFamily: 'var(--font-display)', color: 'var(--text-main)' }}>
                    Faixa instrumental ou sem letra
                  </strong>
                  <p style={{ fontSize: '0.88rem' }}>
                    Esta obra não possui letra disponível no momento. Aproveite a ficha técnica e o
                    player para acompanhar a audição.
                  </p>
                </div>
              ) : letraDaFaixa.linhasSincronizadas.length > 0 ? (
                <div className="lyrics-list">
                  {letraDaFaixa.linhasSincronizadas.map((linha, idx) => {
                    const ativa = musicaAtual?.id === musicaDetalhe.id && idx === indiceVersoAtivo;
                    const versoOrig = linha.texto || '♪';
                    const versoPt = linhasTraducao[idx]?.trim() || '';
                    const mostrarPt = Boolean(versoPt) && modoEfetivo === 'dual';

                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`lyric-line-btn ${ativa ? 'is-active' : ''}`}
                        onClick={() => irParaTempo(linha.tempoSegundos)}
                      >
                        <span className="lyric-ts">{linha.tempoFormatado}</span>
                        <span className="od-stack" style={{ '--od-gap': '2px' } as CSSProperties}>
                          <span className="lyric-orig">{versoOrig}</span>
                          {mostrarPt && <span className="lyric-pt">{versoPt}</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : modoEfetivo === 'dual' && letraDaFaixa.traducaoPortugues ? (
                <div className="lyrics-list">
                  {(letraDaFaixa.letraOriginal ?? '').split(/\r?\n/).map((verso, idx) => {
                    const trad = linhasTraducao[idx]?.trim() || '';
                    return (
                      <div key={idx} className="lyric-line-static">
                        <span className="lyric-orig">{verso || '\u00A0'}</span>
                        {trad && trad !== verso.trim() && <span className="lyric-pt">{trad}</span>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="catalogo-letra-texto">{letraDaFaixa.letraOriginal}</div>
              )}
            </div>
          </div>
        </article>
      </section>
    );
  }

  // =========================================================================
  // VISÃO 1: GRADE DO CATÁLOGO (TOOLBAR + CARDS QUADRADOS + PAGINAÇÃO)
  // =========================================================================
  const termo = buscaGlobal.trim().toLowerCase();

  const listaFiltrada = musicas
    .filter((m) => {
      if (somenteFavoritas && !ehFavorita(m.id)) return false;
      if (generoFiltro !== 'Todos' && !m.generos.some((g) => g.nome === generoFiltro)) {
        return false;
      }
      if (
        artistaFiltro &&
        !m.artistas.some((a) => a.toLowerCase() === artistaFiltro.toLowerCase())
      ) {
        return false;
      }
      if (termo) {
        const texto = `${m.titulo} ${m.artistas.join(' ')} ${m.albumTitulo ?? ''} ${m.generos.map((g) => g.nome).join(' ')}`.toLowerCase();
        if (!texto.includes(termo)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (ordenacao === 'titulo') return a.titulo.localeCompare(b.titulo, 'pt-BR');
      if (ordenacao === 'ano') {
        return String(b.albumDataLancamento ?? '').localeCompare(
          String(a.albumDataLancamento ?? '')
        );
      }
      return b.id - a.id;
    });

  const totalPaginas = Math.max(1, Math.ceil(listaFiltrada.length / ITENS_POR_PAGINA));
  const paginaSegura = Math.min(paginaAtual, totalPaginas);
  const inicio = (paginaSegura - 1) * ITENS_POR_PAGINA;
  const itensPagina = listaFiltrada.slice(inicio, inicio + ITENS_POR_PAGINA);
  const intervaloInicio = listaFiltrada.length > 0 ? inicio + 1 : 0;
  const intervaloFim = inicio + itensPagina.length;

  const temFiltroAtivo =
    somenteFavoritas || generoFiltro !== 'Todos' || Boolean(artistaFiltro) || Boolean(termo);

  function limparTodosFiltros() {
    setGeneroFiltro('Todos');
    setPaginaAtual(1);
    onLimparFiltrosGlobais();
  }

  return (
    <section className="section-block">
      <div className="section-bar">
        <div>
          <h1 className="section-heading" style={{ fontSize: '1.35rem' }}>
            {somenteFavoritas
              ? 'Minhas Favoritas'
              : artistaFiltro
                ? `Obras de ${artistaFiltro}`
                : 'Catálogo Musical'}
          </h1>
          <p className="section-subtitle">
            {listaFiltrada.length > 0
              ? `Mostrando ${intervaloInicio}–${intervaloFim} de ${listaFiltrada.length} obra(s) · Página ${paginaSegura} de ${totalPaginas}`
              : '0 obras encontradas para os filtros atuais.'}
          </p>
        </div>

        {temFiltroAtivo && (
          <button type="button" className="btn-secondary" onClick={limparTodosFiltros}>
            Limpar filtros
          </button>
        )}
      </div>

      <div className="catalog-toolbar">
        <div className="pill-strip" style={{ flex: '1 1 320px' }}>
          {['Todos', ...generos.map((g) => g.nome)].map((nome) => (
            <button
              key={nome}
              type="button"
              className="genre-pill-btn"
              aria-pressed={generoFiltro === nome}
              onClick={() => {
                setGeneroFiltro(nome);
                setPaginaAtual(1);
              }}
            >
              {nome}
            </button>
          ))}
        </div>

        <div className="od-row" style={{ '--od-gap': '10px' } as CSSProperties}>
          <label htmlFor="catalogSortSelect" className="sr-only">
            Ordenar por
          </label>
          <select
            id="catalogSortSelect"
            className="select-pill"
            value={ordenacao}
            onChange={(e) => {
              setOrdenacao(e.target.value as OrdenacaoCatalogo);
              setPaginaAtual(1);
            }}
          >
            <option value="recente">Adicionadas recentemente</option>
            <option value="titulo">Título (A–Z)</option>
            <option value="ano">Lançamento mais recente</option>
          </select>
        </div>
      </div>

      {itensPagina.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>
            Nenhuma música corresponde aos filtros atuais.
          </p>
          <p style={{ fontSize: '0.88rem' }}>
            Tente limpar a busca ou selecionar outro gênero.
          </p>
          {temFiltroAtivo && (
            <button type="button" className="btn-primary" onClick={limparTodosFiltros}>
              Ver todo o acervo
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="popular-rail">
            {itensPagina.map((m) => {
              const favorita = ehFavorita(m.id);
              const tocandoEsta = musicaAtual?.id === m.id && tocando;

              return (
                <article key={m.id} className="framed-song-card">
                  <button
                    type="button"
                    className="framed-cover-btn"
                    aria-label={`Abrir dossiê de ${m.titulo}`}
                    onClick={() => abrirDossie(m.id)}
                  >
                    <img
                      className="od-media od-media-cover"
                      style={{ '--od-ratio': '1 / 1' } as CSSProperties}
                      src={m.albumCapaUrl || CAPA_FALLBACK}
                      alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                      loading="lazy"
                    />
                  </button>

                  <div className="framed-card-meta">
                    <button
                      type="button"
                      className="framed-card-title od-truncate"
                      onClick={() => abrirDossie(m.id)}
                    >
                      {m.titulo}
                    </button>
                    <span className="framed-card-artist od-truncate">
                      {m.artistas.join(', ')}
                    </span>
                    <span className="mono-tag od-truncate">
                      {m.generos.map((g) => g.nome).join(' · ') || 'Sem gênero'} ·{' '}
                      {formatarDataAlbum(m.albumDataLancamento, m.albumDataPrecisao)}
                    </span>
                  </div>

                  <div className="framed-card-foot">
                    <span className="mono-tag">{formatarDuracaoMs(m.duracaoMs)}</span>
                    <div className="od-row" style={{ '--od-gap': '8px' } as CSSProperties}>
                      <button
                        type="button"
                        className="card-tiny-btn"
                        aria-pressed={favorita}
                        aria-label={`Favoritar ${m.titulo}`}
                        onClick={() => clicarFavorito(m)}
                      >
                        <Icon name={favorita ? 'heart-fill' : 'heart'} size={15} />
                      </button>
                      <button
                        type="button"
                        className="card-tiny-btn"
                        aria-label={`${tocandoEsta ? 'Pausar' : 'Tocar'} ${m.titulo}`}
                        onClick={() => selecionarMusica(m, true)}
                      >
                        <Icon name={tocandoEsta ? 'pause' : 'play'} size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPaginas > 1 && (
            <nav className="pagination-bar" aria-label="Paginação do catálogo">
              <button
                type="button"
                className="page-btn"
                disabled={paginaSegura <= 1}
                aria-label="Página anterior"
                onClick={() => {
                  setPaginaAtual(Math.max(1, paginaSegura - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <Icon name="chevron-left" size={14} />
              </button>

              {Array.from({ length: totalPaginas }, (_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    className="page-btn"
                    aria-current={paginaSegura === p ? 'page' : undefined}
                    onClick={() => {
                      setPaginaAtual(p);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                type="button"
                className="page-btn"
                disabled={paginaSegura >= totalPaginas}
                aria-label="Próxima página"
                onClick={() => {
                  setPaginaAtual(Math.min(totalPaginas, paginaSegura + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <Icon name="chevron-right" size={14} />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
