import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { GenreStrip } from '../components/GenreStrip';
import { Icon } from '../components/Icons';
import { useAuth } from '../contexts/AuthContext';
import { usePlayer, usePlayerProgress } from '../contexts/PlayerContext';
import { favoritoService } from '../services/favoritoService';
import { musicaService } from '../services/musicaService';
import type { Genero, LetraResposta, Musica } from '../types/musica';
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

const ITENS_POR_PAGINA = 12;
const CAPA_FALLBACK = 'https://placehold.co/600x600/E8EFF7/1D4ED8?text=Acervo';

function gerarPaginasVisiveis(atual: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const paginas: (number | 'ellipsis')[] = [1];
  const inicio = Math.max(2, atual - 1);
  const fim = Math.min(total - 1, atual + 1);

  if (inicio > 2) paginas.push('ellipsis');
  for (let p = inicio; p <= fim; p++) paginas.push(p);
  if (fim < total - 1) paginas.push('ellipsis');
  paginas.push(total);
  return paginas;
}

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
    carregandoTraducao,
    selecionarMusica,
    irParaTempo,
    alternarTraducao,
  } = usePlayer();
  const { indiceVersoAtivo } = usePlayerProgress();

  const [generoFiltro, setGeneroFiltro] = useState<string>('Todos');
  const [ordenacao, setOrdenacao] = useState<OrdenacaoCatalogo>('recente');
  const [paginaAtual, setPaginaAtual] = useState<number>(1);
  const [buscaDebounced, setBuscaDebounced] = useState<string>(buscaGlobal);
  const [modoLetra, setModoLetra] = useState<'orig' | 'dual'>('orig');
  const [letraLocalState, setLetraLocalState] = useState<{
    musicaId: number;
    dados: LetraResposta | null;
  } | null>(null);
  const [carregandoTraducaoLocal, setCarregandoTraducaoLocal] = useState(false);

  // Estado da paginação real no servidor (funciona acima de 100+ músicas)
  const [itensServidor, setItensServidor] = useState<Musica[]>(musicas);
  const [totalServidor, setTotalServidor] = useState<number>(musicas.length);
  const [carregandoPagina, setCarregandoPagina] = useState<boolean>(false);
  const [favoritasServidor, setFavoritasServidor] = useState<Musica[]>([]);
  const [musicaDetalheRemota, setMusicaDetalheRemota] = useState<Musica | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBuscaDebounced(buscaGlobal);
      setPaginaAtual(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [buscaGlobal]);

  const generoSelecionadoId = useMemo(
    () => (generoFiltro === 'Todos' ? undefined : generos.find((g) => g.nome === generoFiltro)?.id),
    [generoFiltro, generos]
  );

  // Busca paginada no servidor (quando não está em "Somente favoritas")
  useEffect(() => {
    if (somenteFavoritas || musicaInicialId) return;

    let cancelado = false;
    const termoLimpo = buscaDebounced.trim() || undefined;

    musicaService
      .listar({
        pagina: paginaAtual,
        tamanhoPagina: ITENS_POR_PAGINA,
        busca: termoLimpo,
        generoId: generoSelecionadoId,
        artista: artistaFiltro || undefined,
        ordenacao,
      })
      .then((res) => {
        if (!cancelado) {
          setItensServidor(res.itens);
          setTotalServidor(res.total);
          setCarregandoPagina(false);
        }
      })
      .catch(() => {
        if (!cancelado) setCarregandoPagina(false);
      });

    return () => {
      cancelado = true;
    };
  }, [
    somenteFavoritas,
    musicaInicialId,
    paginaAtual,
    buscaDebounced,
    generoSelecionadoId,
    artistaFiltro,
    ordenacao,
    musicas,
  ]);

  // Quando "Somente favoritas" está ativo, carrega a lista completa de favoritas da API
  useEffect(() => {
    if (!somenteFavoritas) return;
    let cancelado = false;

    favoritoService
      .listar()
      .then((lista) => {
        if (!cancelado) setFavoritasServidor(lista);
      })
      .catch(() => {
        if (!cancelado) setFavoritasServidor([]);
      });

    return () => {
      cancelado = true;
    };
  }, [somenteFavoritas]);

  // Busca detalhe da música na API se ela não estiver na página atual em memória
  const musicaEmMemoria = useMemo(() => {
    if (!musicaInicialId) return null;
    return (
      itensServidor.find((m) => m.id === musicaInicialId) ??
      favoritasServidor.find((m) => m.id === musicaInicialId) ??
      musicas.find((m) => m.id === musicaInicialId) ??
      null
    );
  }, [musicaInicialId, itensServidor, favoritasServidor, musicas]);

  useEffect(() => {
    if (!musicaInicialId || musicaEmMemoria) return;
    let cancelado = false;

    musicaService
      .buscarPorId(musicaInicialId)
      .then((m) => {
        if (!cancelado) setMusicaDetalheRemota(m);
      })
      .catch(() => {
        if (!cancelado) setMusicaDetalheRemota(null);
      });

    return () => {
      cancelado = true;
    };
  }, [musicaInicialId, musicaEmMemoria]);

  const musicaDetalhe = musicaInicialId
    ? (musicaEmMemoria ?? (musicaDetalheRemota?.id === musicaInicialId ? musicaDetalheRemota : null))
    : null;

  // Ao abrir o dossiê de uma música:
  // - se não há outra música tocando, carrega no player normalmente
  // - se outra música já está tocando, busca apenas a letra localmente para não interromper o áudio
  useEffect(() => {
    if (!musicaDetalhe || musicaAtual?.id === musicaDetalhe.id) {
      return;
    }

    if (!tocando) {
      selecionarMusica(musicaDetalhe, false);
      return;
    }

    let cancelado = false;
    const alvoId = musicaDetalhe.id;
    musicaService
      .obterLetra(alvoId)
      .then((dados) => {
        if (!cancelado) setLetraLocalState({ musicaId: alvoId, dados });
      })
      .catch(() => {
        if (!cancelado) setLetraLocalState({ musicaId: alvoId, dados: null });
      });

    return () => {
      cancelado = true;
    };
  }, [musicaDetalhe, musicaAtual?.id, tocando, selecionarMusica]);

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

    const ehFaixaDoPlayer = musicaDetalhe && musicaAtual?.id === musicaDetalhe.id;
    const letraAtiva = ehFaixaDoPlayer
      ? letraAtual
      : letraLocalState && musicaDetalhe && letraLocalState.musicaId === musicaDetalhe.id
        ? letraLocalState.dados
        : null;

    if (letraAtiva?.traducaoPortugues) {
      setModoLetra('dual');
      return;
    }

    if (ehFaixaDoPlayer) {
      const res = await alternarTraducao();
      if (res === 'ok') {
        setModoLetra('dual');
      } else if (res === 'ja-em-portugues') {
        setModoLetra('orig');
        onNotificar('Esta letra já está em português.');
      } else {
        onNotificar('Não foi possível traduzir esta letra no momento.');
      }
      return;
    }

    if (!letraAtiva) return;
    setCarregandoTraducaoLocal(true);
    try {
      const traducao = await musicaService.obterTraducao(letraAtiva.musicaId);
      if (!traducao) {
        setModoLetra('orig');
        onNotificar('Esta letra já está em português.');
        return;
      }
      setLetraLocalState((prev) =>
        prev && prev.dados ? { ...prev, dados: { ...prev.dados, traducaoPortugues: traducao } } : prev
      );
      setModoLetra('dual');
    } catch {
      onNotificar('Não foi possível traduzir esta letra no momento.');
    } finally {
      setCarregandoTraducaoLocal(false);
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

    const ehFaixaDoPlayer = musicaAtual?.id === musicaDetalhe.id;
    const letraDaFaixa = ehFaixaDoPlayer
      ? letraAtual?.musicaId === musicaDetalhe.id
        ? letraAtual
        : null
      : letraLocalState?.musicaId === musicaDetalhe.id
        ? letraLocalState.dados
        : null;
    const carregandoLetraExibida = ehFaixaDoPlayer
      ? carregandoLetra
      : letraLocalState?.musicaId !== musicaDetalhe.id;
    const carregandoTraducaoExibida = ehFaixaDoPlayer ? carregandoTraducao : carregandoTraducaoLocal;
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
          {/* COLUNA ESQUERDA: CAPA + FICHA TÉCNICA */}
          <aside className="dossier-aside">
            <div className="dossier-cover-wrap">
              <img
                className="dossier-cover-img"
                src={musicaDetalhe.albumCapaUrl || CAPA_FALLBACK}
                alt={`Capa de ${musicaDetalhe.albumTitulo ?? musicaDetalhe.titulo}`}
              />
            </div>

            <dl className="dossier-specs">
              {musicaDetalhe.albumTitulo && (
                <div className="dossier-spec-row">
                  <dt className="spec-label">Álbum</dt>
                  <dd className="spec-value">{musicaDetalhe.albumTitulo}</dd>
                </div>
              )}

              <div className="dossier-spec-row">
                <dt className="spec-label">Lançamento</dt>
                <dd className="spec-value">
                  {formatarDataAlbum(
                    musicaDetalhe.albumDataLancamento,
                    musicaDetalhe.albumDataPrecisao
                  )}
                </dd>
              </div>

              <div className="dossier-spec-row">
                <dt className="spec-label">Duração</dt>
                <dd className="spec-value">
                  {formatarDuracaoMs(musicaDetalhe.duracaoMs)}
                </dd>
              </div>

              <div className="dossier-spec-row dossier-spec-generos">
                <dt className="spec-label">Gêneros</dt>
                <dd className="dossier-generos-lista">
                  {musicaDetalhe.generos.length > 0 ? (
                    musicaDetalhe.generos.map((g) => (
                      <span key={g.id} className="genre-chip">
                        {g.nome}
                      </span>
                    ))
                  ) : (
                    <span className="spec-value">Não informado</span>
                  )}
                </dd>
              </div>
            </dl>
          </aside>

          {/* COLUNA DIREITA: TÍTULO, AÇÕES, HISTÓRIA E LETRA SINCRONIZADA */}
          <div className="dossier-main">
            <div className="dossier-header">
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
              <h2 className="section-heading dossier-sub-heading">
                História &amp; Curiosidades
              </h2>
              <p className="story-body">
                {musicaDetalhe.descricao ||
                  'Nenhuma curiosidade cadastrada para esta obra ainda.'}
              </p>

              {outrasDoAlbum.length > 0 && (
                <div className="od-cluster dossier-siblings">
                  <span className="mono-tag">Outras faixas do álbum:</span>
                  {outrasDoAlbum.map((faixa) => (
                    <button
                      key={faixa.id}
                      type="button"
                      className="btn-secondary dossier-sibling-btn"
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
                <h2 className="section-heading dossier-sub-heading">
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
                        disabled={carregandoTraducaoExibida}
                        onClick={() => selecionarModoLetra('orig')}
                      >
                        Original
                      </button>
                      <button
                        type="button"
                        className="lyric-tab-btn"
                        role="tab"
                        aria-selected={modoEfetivo === 'dual'}
                        disabled={carregandoTraducaoExibida}
                        onClick={() => selecionarModoLetra('dual')}
                      >
                        {carregandoTraducaoExibida && modoEfetivo !== 'dual'
                          ? 'Traduzindo...'
                          : 'Bilíngue'}
                      </button>
                    </div>
                  )}
              </div>

              {carregandoLetraExibida ? (
                <p className="catalogo-letra-aviso">Buscando letra sincronizada...</p>
              ) : !letraDaFaixa ||
                (!letraDaFaixa.letraOriginal && letraDaFaixa.linhasSincronizadas.length === 0) ? (
                <div className="empty-state">
                  <strong className="dossier-empty-title">
                    Faixa instrumental ou sem letra
                  </strong>
                  <p className="catalogo-letra-aviso">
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
                        onClick={() => {
                          if (musicaAtual?.id === musicaDetalhe.id) {
                            irParaTempo(linha.tempoSegundos);
                          } else {
                            selecionarMusica(musicaDetalhe, true);
                          }
                        }}
                      >
                        <span className="lyric-ts">{linha.tempoFormatado}</span>
                        <span className="lyric-line-text">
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
  // VISÃO 1: GRADE DO CATÁLOGO (TOOLBAR + CARDS QUADRADOS + PAGINAÇÃO SERVER-SIDE)
  // =========================================================================
  const termo = buscaDebounced.trim().toLowerCase();

  let itensPagina: Musica[];
  let totalObras: number;

  if (somenteFavoritas) {
    const filtradas = favoritasServidor
      .filter((m) => {
        if (!ehFavorita(m.id)) return false;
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

    totalObras = filtradas.length;
    const paginasFav = Math.max(1, Math.ceil(totalObras / ITENS_POR_PAGINA));
    const pagFavSegura = Math.min(paginaAtual, paginasFav);
    const iniFav = (pagFavSegura - 1) * ITENS_POR_PAGINA;
    itensPagina = filtradas.slice(iniFav, iniFav + ITENS_POR_PAGINA);
  } else {
    totalObras = totalServidor;
    itensPagina = itensServidor;
  }

  const totalPaginas = Math.max(1, Math.ceil(totalObras / ITENS_POR_PAGINA));
  const paginaSegura = Math.min(paginaAtual, totalPaginas);
  const inicio = (paginaSegura - 1) * ITENS_POR_PAGINA;
  const intervaloInicio = totalObras > 0 ? inicio + 1 : 0;
  const intervaloFim = inicio + itensPagina.length;

  const temFiltroAtivo =
    somenteFavoritas || generoFiltro !== 'Todos' || Boolean(artistaFiltro) || Boolean(buscaGlobal.trim());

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
            {carregandoPagina
              ? 'Carregando obras...'
              : totalObras > 0
                ? `Mostrando ${intervaloInicio}–${intervaloFim} de ${totalObras} obra(s) · Página ${paginaSegura} de ${totalPaginas}`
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
        <GenreStrip
          opcoes={['Todos', ...generos.map((g) => g.nome)]}
          selecionado={generoFiltro}
          onSelecionar={(nome) => {
            setGeneroFiltro(nome);
            setPaginaAtual(1);
            if (!somenteFavoritas) setCarregandoPagina(true);
          }}
          style={{ flex: '1 1 320px', minWidth: 0 }}
        />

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
              if (!somenteFavoritas) setCarregandoPagina(true);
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

              {gerarPaginasVisiveis(paginaSegura, totalPaginas).map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`ellipsis-${idx}`} className="mono-tag" style={{ paddingInline: 6 }}>
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className="page-btn"
                    aria-current={paginaSegura === item ? 'page' : undefined}
                    onClick={() => {
                      setPaginaAtual(item);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    {item}
                  </button>
                )
              )}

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
