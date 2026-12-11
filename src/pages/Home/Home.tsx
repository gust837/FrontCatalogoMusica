import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { GenreStrip } from '../../components/GenreStrip';
import { Icon } from '../../components/Icons';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import type { Genero, Musica } from '../../types/musica';
import { formatarDataAlbum, formatarDuracaoMs } from '../../utils/formatadores';
import '../../styles/artistas.css';
import '../../styles/home.css';

interface HomePageProps {
  musicas: Musica[];
  generos: Genero[];
  onAbrirMusica: (musicaId: number) => void;
  onSelecionarArtista: (nomeArtista: string) => void;
  onNotificar: (msg: string) => void;
  onPedirLogin: () => void;
}

interface ArtistaPopular {
  nome: string;
  imagemUrl: string | null;
  capaFallback: string | null;
  contagem: number;
}

const CAPA_FALLBACK = 'https://placehold.co/600x600/E8EFF7/1D4ED8?text=Acervo';

export function HomePage({
  musicas,
  generos,
  onAbrirMusica,
  onSelecionarArtista,
  onNotificar,
  onPedirLogin,
}: HomePageProps) {
  const { ehFavorita, alternarFavorito } = useAuth();
  const { musicaAtual, tocando, selecionarMusica } = usePlayer();

  const [generoAtivo, setGeneroAtivo] = useState<string>('Todos');
  const [indiceCarrossel, setIndiceCarrossel] = useState<number>(0);
  const [pausarCarrossel, setPausarCarrossel] = useState<boolean>(false);
  const [offsetHistorias, setOffsetHistorias] = useState<number>(0);
  const obrasRailRef = useRef<HTMLDivElement | null>(null);
  const artistasRailRef = useRef<HTMLDivElement | null>(null);

  function rolarTrilho(ref: { current: HTMLDivElement | null }, direcao: -1 | 1) {
    const el = ref.current;
    if (!el) return;
    const passo = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direcao * passo, behavior: 'smooth' });
  }

  const musicasFiltradas = useMemo(
    () =>
      generoAtivo === 'Todos'
        ? musicas
        : musicas.filter((m) => m.generos.some((g) => g.nome === generoAtivo)),
    [musicas, generoAtivo]
  );

  const totalCarrossel = musicas.length;
  const indiceSeguro =
    totalCarrossel > 0
      ? ((indiceCarrossel % totalCarrossel) + totalCarrossel) % totalCarrossel
      : 0;

  useEffect(() => {
    if (pausarCarrossel || totalCarrossel <= 1) return;
    const timer = window.setInterval(() => {
      setIndiceCarrossel((atual) => (atual + 1) % totalCarrossel);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [pausarCarrossel, totalCarrossel]);

  function moverCarrossel(direcao: number) {
    if (totalCarrossel === 0) return;
    setIndiceCarrossel((atual) => (atual + direcao + totalCarrossel) % totalCarrossel);
  }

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

  const offsetsVisiveis =
    totalCarrossel >= 7
      ? [-3, -2, -1, 0, 1, 2, 3]
      : totalCarrossel >= 5
        ? [-2, -1, 0, 1, 2]
        : totalCarrossel >= 3
          ? [-1, 0, 1]
          : totalCarrossel > 0
            ? [0]
            : [];

  const musicaCentral = totalCarrossel > 0 ? musicas[indiceSeguro] : null;
  const sufixoGenero = generoAtivo !== 'Todos' ? ` · ${generoAtivo}` : '';

  // 1. Obras populares (até 8 faixas)
  const obrasPopulares = musicasFiltradas.slice(0, 8);

  // 2. Artistas populares (usando foto real do artista quando disponível)
  const artistasPopulares = useMemo(() => {
    const mapaArtistas = new Map<string, ArtistaPopular>();
    for (const m of musicasFiltradas) {
      if (m.artistasDetalhes && m.artistasDetalhes.length > 0) {
        for (const art of m.artistasDetalhes) {
          const atual = mapaArtistas.get(art.nome);
          if (!atual) {
            mapaArtistas.set(art.nome, {
              nome: art.nome,
              imagemUrl: art.imagemUrl,
              capaFallback: m.albumCapaUrl,
              contagem: 1,
            });
          } else {
            atual.contagem += 1;
            if (!atual.imagemUrl && art.imagemUrl) atual.imagemUrl = art.imagemUrl;
            if (!atual.capaFallback && m.albumCapaUrl) atual.capaFallback = m.albumCapaUrl;
          }
        }
      } else {
        for (const nomeArt of m.artistas) {
          const atual = mapaArtistas.get(nomeArt);
          if (!atual) {
            mapaArtistas.set(nomeArt, {
              nome: nomeArt,
              imagemUrl: null,
              capaFallback: m.albumCapaUrl,
              contagem: 1,
            });
          } else {
            atual.contagem += 1;
          }
        }
      }
    }
    return Array.from(mapaArtistas.values())
      .sort((a, b) => b.contagem - a.contagem || a.nome.localeCompare(b.nome, 'pt-BR'))
      .slice(0, 12);
  }, [musicasFiltradas]);

  // 3. Adicionados recentemente (últimos 4 por ID desc)
  const recentes = useMemo(
    () => [...musicasFiltradas].sort((a, b) => b.id - a.id).slice(0, 4),
    [musicasFiltradas]
  );

  // 4. Histórias & Bastidores (4 por vez, rotacionáveis)
  const poolHistorias = musicasFiltradas;
  const qtdHistorias = Math.min(4, poolHistorias.length);
  const inicioHistorias = poolHistorias.length > 0 ? offsetHistorias % poolHistorias.length : 0;
  const historiasVisiveis: Musica[] = [];
  for (let i = 0; i < qtdHistorias; i++) {
    historiasVisiveis.push(poolHistorias[(inicioHistorias + i) % poolHistorias.length]);
  }

  return (
    <div className="od-stack" style={{ '--od-gap': '28px' } as CSSProperties}>
      {/* CARROSSEL EM PROFUNDIDADE (COVERFLOW — INDEPENDENTE DO FILTRO) */}
      <section
        className="coverflow-section"
        aria-label="Destaques do acervo"
        onMouseEnter={() => setPausarCarrossel(true)}
        onMouseLeave={() => setPausarCarrossel(false)}
      >
        {totalCarrossel === 0 ? (
          <div className="empty-state">
            <p>Nenhuma música cadastrada no acervo ainda.</p>
          </div>
        ) : (
          <>
            <div className="coverflow-stage">
              {totalCarrossel > 1 && (
                <button
                  type="button"
                  className="cf-nav-arrow prev"
                  aria-label="Obra anterior"
                  onClick={() => moverCarrossel(-1)}
                >
                  <Icon name="chevron-left" size={18} />
                </button>
              )}

              <div className="coverflow-track">
                {offsetsVisiveis.map((off) => {
                  const idx = (indiceSeguro + off + totalCarrossel) % totalCarrossel;
                  const m = musicas[idx];
                  const central = off === 0;

                  return (
                    <div
                      key={m.id}
                      className="cf-card"
                      data-offset={off}
                      role="button"
                      tabIndex={central ? 0 : -1}
                      aria-label={`${m.titulo} — ${m.artistas.join(', ')}`}
                      onClick={() => (central ? onAbrirMusica(m.id) : setIndiceCarrossel(idx))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (central) onAbrirMusica(m.id);
                          else setIndiceCarrossel(idx);
                        }
                      }}
                    >
                      <div className="cf-card-media">
                        <img
                          className="od-media od-media-cover"
                          src={m.albumCapaUrl || CAPA_FALLBACK}
                          alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                        />
                        <div className="cf-card-scrim">
                          <div className="cf-scrim-content od-fill">
                            <strong className="cf-title od-truncate">{m.titulo}</strong>
                            <span className="cf-artist od-truncate">{m.artistas.join(', ')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalCarrossel > 1 && (
                <button
                  type="button"
                  className="cf-nav-arrow next"
                  aria-label="Próxima obra"
                  onClick={() => moverCarrossel(1)}
                >
                  <Icon name="chevron-right" size={18} />
                </button>
              )}
            </div>

            {musicaCentral && (
              <div key={musicaCentral.id} className="cf-curiosidade-card">
                <div className="cf-curiosidade-topo">
                  <div className="od-cluster">
                    {musicaCentral.generos.map((g) => (
                      <span key={g.id} className="genre-chip">
                        {g.nome}
                      </span>
                    ))}
                    {musicaCentral.albumTitulo && (
                      <span className="cf-curiosidade-album">
                        Álbum: <strong>{musicaCentral.albumTitulo}</strong> (
                          {formatarDataAlbum(
                            musicaCentral.albumDataLancamento,
                            musicaCentral.albumDataPrecisao
                          )}
                        )
                      </span>
                    )}
                  </div>

                  <div className="od-row">
                    <button type='button' className="card-tiny-btn" aria-label={`Favoritar ${musicaCentral.titulo}`} aria-pressed={ehFavorita(musicaCentral.id)} onClick={() => clicarFavorito(musicaCentral)}>
                      <Icon name={ehFavorita(musicaCentral.id) ? 'heart-fill' : 'heart'} size={15}/>
                    </button>

                    <button type='button' className="btn-secondary cf-btn-compacto" onClick={() => selecionarMusica(musicaCentral, true)}>
                      <Icon name={musicaAtual?.id === musicaCentral.id && tocando ? 'pause' : 'play'} size={14}/>
                      <span>{musicaAtual?.id === musicaCentral.id && tocando ? 'Pausar' : 'Ouvir'}</span>
                    </button>

                    <button type='button' className="btn-primary cf-btn-compacto" onClick={() => onAbrirMusica(musicaCentral.id)}>
                      Ler ficha &amp; letra
                    </button>
                  </div>
                </div>

                <p className="cf-curiosidade-texto">{musicaCentral.descricao || 'Clique em "Ler ficha & letra" para explorar a história e a letra dessa faixa.'}</p>
              </div>
            )}
          </>
        )}
      </section>

      {/* EXPLORAR POR GÊNERO */}
      <section className="section-block" aria-label="Selecionar gênero">
        <div className="section-bar">
          <h2 className="section-heading">Explorar por gênero</h2>
        </div>
        <GenreStrip
          opcoes={['Todos', ...generos.map((g) => g.nome)]}
          selecionado={generoAtivo}
          onSelecionar={(nome) => {
            setGeneroAtivo(nome);
            setOffsetHistorias(0);
          }}
        />
      </section>

      {musicasFiltradas.length === 0 ? (
        <section className="section-block home-section" aria-label="Sem resultados para o gênero">
          <div className="empty-state">
            <p>Nenhuma obra encontrada em {generoAtivo}.</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setGeneroAtivo('Todos')}
            >
              Mostrar todos os gêneros
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* 1. OBRAS POPULARES */}
          <section className="section-block home-section" aria-label="Obras populares">
            <div className="section-bar">
              <div className="section-title-group">
                <h2 className="section-heading">Obras populares{sufixoGenero}</h2>
                <p className="section-subtitle">
                  As faixas mais consultadas para ficha técnica e letra sincronizada.
                </p>
              </div>
              {obrasPopulares.length > 4 && (
                <div className="od-row" style={{ '--od-gap': '6px' } as CSSProperties}>
                  <button
                    type="button"
                    className="mini-arrow-btn"
                    aria-label="Obras anteriores"
                    onClick={() => rolarTrilho(obrasRailRef, -1)}
                  >
                    <Icon name="chevron-left" size={15} />
                  </button>
                  <button
                    type="button"
                    className="mini-arrow-btn"
                    aria-label="Próximas obras"
                    onClick={() => rolarTrilho(obrasRailRef, 1)}
                  >
                    <Icon name="chevron-right" size={15} />
                  </button>
                </div>
              )}
            </div>

            <div ref={obrasRailRef} className="home-songs-rail">
              {obrasPopulares.map((m) => {
                const favorita = ehFavorita(m.id);
                const tocandoEsta = musicaAtual?.id === m.id && tocando;

                return (
                  <article key={m.id} className="framed-song-card">
                    <button
                      type="button"
                      className="framed-cover-btn"
                      aria-label={`Abrir dossiê de ${m.titulo}`}
                      onClick={() => onAbrirMusica(m.id)}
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
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        {m.titulo}
                      </button>
                      <span className="framed-card-artist od-truncate">
                        {m.artistas.join(', ')}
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
          </section>

          {/* 2. ARTISTAS POPULARES */}
          <section className="section-block home-section" aria-label="Artistas populares">
            <div className="section-bar">
              <div className="section-title-group">
                <h2 className="section-heading">Artistas populares{sufixoGenero}</h2>
                <p className="section-subtitle">
                  Clique em um artista para abrir suas obras no catálogo.
                </p>
              </div>
              {artistasPopulares.length > 6 && (
                <div className="od-row" style={{ '--od-gap': '6px' } as CSSProperties}>
                  <button
                    type="button"
                    className="mini-arrow-btn"
                    aria-label="Artistas anteriores"
                    onClick={() => rolarTrilho(artistasRailRef, -1)}
                  >
                    <Icon name="chevron-left" size={15} />
                  </button>
                  <button
                    type="button"
                    className="mini-arrow-btn"
                    aria-label="Próximos artistas"
                    onClick={() => rolarTrilho(artistasRailRef, 1)}
                  >
                    <Icon name="chevron-right" size={15} />
                  </button>
                </div>
              )}
            </div>

            <div ref={artistasRailRef} className="home-artists-rail">
              {artistasPopulares.map((art) => {
                const foto = art.imagemUrl || art.capaFallback || CAPA_FALLBACK;
                return (
                  <button
                    key={art.nome}
                    type="button"
                    className="artist-card"
                    onClick={() => onSelecionarArtista(art.nome)}
                  >
                    <span className="artist-thumb-wrap">
                      <img className="od-media" src={foto} alt={art.nome} loading="lazy" />
                    </span>
                    <span className="artist-card-info">
                      <strong className="artist-card-name od-truncate">{art.nome}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. ADICIONADOS RECENTEMENTE */}
          <section className="section-block home-section" aria-label="Adicionados recentemente">
            <div className="section-bar">
              <div className="section-title-group">
                <h2 className="section-heading">Adicionados recentemente{sufixoGenero}</h2>
                <p className="section-subtitle">
                  Últimas obras cadastradas ou importadas para o acervo.
                </p>
              </div>
            </div>

            <div className="recent-grid">
              {recentes.map((m) => {
                const favorita = ehFavorita(m.id);
                const tocandoEsta = musicaAtual?.id === m.id && tocando;

                return (
                  <article key={m.id} className="recent-song-card">
                    <button
                      type="button"
                      className="recent-cover-btn"
                      aria-label={`Abrir dossiê de ${m.titulo}`}
                      onClick={() => onAbrirMusica(m.id)}
                    >
                      <img
                        className="od-media od-media-cover"
                        src={m.albumCapaUrl || CAPA_FALLBACK}
                        alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                        loading="lazy"
                      />
                    </button>

                    <div className="recent-info od-fill">
                      <button
                        type="button"
                        className="recent-title od-truncate"
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        {m.titulo}
                      </button>
                      <span className="recent-sub od-truncate">
                        {m.artistas.join(', ')}
                        {m.albumTitulo ? ` · ${m.albumTitulo}` : ''}
                      </span>
                      <div className="recent-meta-row">
                        <span className="recent-date-badge">
                          {formatarDataAlbum(m.albumDataLancamento, m.albumDataPrecisao)}
                        </span>
                        <span className="mono-tag">{formatarDuracaoMs(m.duracaoMs)}</span>
                      </div>
                    </div>

                    <div className="recent-actions">
                      <button
                        type="button"
                        className="card-tiny-btn"
                        aria-pressed={favorita}
                        aria-label={`Favoritar ${m.titulo}`}
                        onClick={() => clicarFavorito(m)}
                      >
                        <Icon name={favorita ? 'heart-fill' : 'heart'} size={14} />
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
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. HISTÓRIAS & BASTIDORES */}
          <section className="section-block home-section" aria-label="Histórias e bastidores">
            <div className="section-bar">
              <div className="section-title-group">
                <h2 className="section-heading">Histórias &amp; Bastidores{sufixoGenero}</h2>
                <p className="section-subtitle">
                  Curiosidades de estúdio e contexto de composição vinculadas a cada faixa.
                </p>
              </div>
              {poolHistorias.length > 4 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.8rem' }}
                  onClick={() => setOffsetHistorias((atual) => atual + 4)}
                >
                  <span>Outras curiosidades</span>
                </button>
              )}
            </div>

            <div className="stories-grid">
              {historiasVisiveis.map((m) => {
                const favorita = ehFavorita(m.id);
                const tocandoEsta = musicaAtual?.id === m.id && tocando;

                return (
                  <article key={m.id} className="story-card">
                    <div className="story-song-head">
                      <button
                        type="button"
                        className="story-cover-btn"
                        aria-label={`Abrir dossiê de ${m.titulo}`}
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        <img
                          className="od-media od-media-cover"
                          src={m.albumCapaUrl || CAPA_FALLBACK}
                          alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                          loading="lazy"
                        />
                      </button>

                      <div className="story-song-identity od-fill">
                        <button
                          type="button"
                          className="story-song-title od-truncate"
                          onClick={() => onAbrirMusica(m.id)}
                        >
                          {m.titulo}
                        </button>
                        <span className="story-song-sub od-truncate">
                          {m.artistas.join(', ')}
                          {m.albumTitulo ? ` · ${m.albumTitulo}` : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="card-tiny-btn"
                        aria-label={`${tocandoEsta ? 'Pausar' : 'Ouvir'} ${m.titulo}`}
                        onClick={() => selecionarMusica(m, true)}
                      >
                        <Icon name={tocandoEsta ? 'pause' : 'play'} size={14} />
                      </button>
                    </div>

                    <div className="story-card-body">
                      <div className="story-meta-row">
                        <span className="story-tag-pill">
                          {m.generos[0]?.nome ?? 'Acervo'}
                        </span>
                        <span className="mono-tag">
                          {formatarDataAlbum(m.albumDataLancamento, m.albumDataPrecisao)}
                        </span>
                      </div>
                      <p className="story-excerpt od-clamp-3">
                        {m.descricao ||
                          'Explore a ficha técnica, curiosidades de gravação e letra sincronizada desta faixa.'}
                      </p>
                    </div>

                    <div className="story-card-foot">
                      <button
                        type="button"
                        className="story-read-btn"
                        onClick={() => onAbrirMusica(m.id)}
                      >
                        <span>Abrir ficha e letra</span>
                        <Icon name="chevron-right" size={14} />
                      </button>

                      <button
                        type="button"
                        className="card-tiny-btn"
                        aria-pressed={favorita}
                        aria-label={`Favoritar ${m.titulo}`}
                        onClick={() => clicarFavorito(m)}
                      >
                        <Icon name={favorita ? 'heart-fill' : 'heart'} size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
