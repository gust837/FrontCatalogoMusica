import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { usePlayer } from "../contexts/PlayerContext";
import type { Musica, Genero } from "../types/musica";
import { formatarDataAlbum, formatarDuracaoMs } from "../utils/formatadores";
import { Icon } from "../components/Icons";
import "../styles/catalogo.css";

interface CatalogoPageProps {
    musicas: Musica[];
    generos: Genero[];
    buscaGlobal: string;
    somenteFavoritas: boolean;
    artistaFiltro: string | null;
    musicaInicialId: number | null;
    onLimparArtistasFiltro: () => void;
    onNotificar: (msg: string) => void;
    onPedirLogin: () => void;
}

export function CatalogoPage({
    musicas,
    generos,
    buscaGlobal,
    somenteFavoritas,
    artistaFiltro,
    musicaInicialId,
    onLimparArtistasFiltro,
    onNotificar,
    onPedirLogin,
}: CatalogoPageProps) {
    const { ehFavorita, alternarFavorito } = useAuth();
    const { musicaAtual, letraAtual, carregandoLetra, tocando, indiceVersoAtivo, mostrarTraducao, carregandoTraducao, selecionarMusica, irParaTempo, alternarTraducao } = usePlayer();

    const [generoFiltro, setGeneroFiltro] = useState<string>('Todos');
    const [musicaSelecionadaId, setMusicaSelecionadaId] = useState<number | null>(null);
    const [ultimoInicialId, setUltimoInicialId] = useState<number | null>(musicaInicialId);

    if (musicaInicialId !== ultimoInicialId) {
        setUltimoInicialId(musicaInicialId);
        setMusicaSelecionadaId(musicaInicialId);
    }

    const termo = buscaGlobal.trim().toLowerCase();

    const listarFiltrada = musicas.filter((m) => {
        if (somenteFavoritas && !ehFavorita(m.id)) return false;
        if (generoFiltro !== 'Todos' && !m.generos.some((g) => g.nome === generoFiltro)) return false;
        if (artistaFiltro && !m.artistas.some((a) => a.toLowerCase() === artistaFiltro.toLowerCase())) {
            return false;
        }
        if (termo) {
            const texto = `${m.titulo} ${m.artistas.join(' ')} ${m.albumTitulo ?? ''}`.toLowerCase();
            if (!texto.includes(termo)) return false;
        }
        return true;
    });

    const musicaDetalhe = musicas.find((m) => m.id === musicaSelecionadaId) ?? listarFiltrada[0] ?? null;

    useEffect(() => {
        if (musicaDetalhe && musicaAtual?.id !== musicaDetalhe.id) {
            selecionarMusica(musicaDetalhe, false);
        }
    }, [musicaDetalhe, musicaAtual?.id, selecionarMusica]);

    async function clicarFavorito(musica: Musica) {
        const res = await alternarFavorito(musica.id);
        if (res === 'nao-logado') {
            onNotificar('Faça login para salvar músicas favoritas.');
            onPedirLogin();
        } else if (res === 'adicionado') {
            onNotificar(`"${musica.titulo}" adicionada às favoritas.`);
        } else {
            onNotificar(`"${musica.titulo}" removida das favoritas.`);
        }
    }

    async function clicarTraduzir() {
        const res = await alternarTraducao();
        if (res === 'erro') {
            onNotificar('Não foi possível traduzir esta letra no momento.')
        }
    }

   return (
    <div className="catalogo-page">
      {/* CABEÇALHO E FILTROS */}
      <div className="catalogo-topo">
        <div>
          <h1 className="section-heading">
            {somenteFavoritas ? 'Minhas Músicas Favoritas' : 'Catálogo & Letras'}
          </h1>
          <p className="catalogo-subtitulo">
            {listarFiltrada.length}{' '}
            {listarFiltrada.length === 1 ? 'obra encontrada' : 'obras encontradas'}
          </p>
        </div>

        <div className="catalogo-filtros">
          {artistaFiltro && (
            <button type="button" className="btn-secondary" onClick={onLimparArtistasFiltro}>
              Artista: {artistaFiltro} ✕
            </button>
          )}

          <select
            className="text-input catalogo-select"
            value={generoFiltro}
            onChange={(e) => setGeneroFiltro(e.target.value)}
            aria-label="Filtrar por gênero"
          >
            <option value="Todos">Todos os gêneros</option>
            {generos.map((g) => (
              <option key={g.id} value={g.nome}>
                {g.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* GRADE: LISTA À ESQUERDA + FICHA TÉCNICA & LETRA À DIREITA */}
      <div className="catalogo-grid">
        <div className="catalogo-lista">
          {listarFiltrada.length === 0 ? (
            <div className="surface-card catalogo-vazio">
              Nenhuma música encontrada com os filtros atuais.
            </div>
          ) : (
            listarFiltrada.map((m) => {
              const selecionada = musicaDetalhe?.id === m.id;
              const favorita = ehFavorita(m.id);

              return (
                <div
                  key={m.id}
                  className={`surface-card catalogo-item ${selecionada ? 'is-selecionada' : ''}`}
                  onClick={() => setMusicaSelecionadaId(m.id)}
                >
                  <div className="catalogo-item-linha">
                    <img
                      src={m.albumCapaUrl || 'https://placehold.co/120x120/E8EFF7/1D4ED8?text=♪'}
                      alt={m.titulo}
                      className="row-thumb od-media-cover"
                    />
                    <div className="od-field od-fill">
                      <strong className="od-truncate catalogo-item-titulo">{m.titulo}</strong>
                      <span className="od-truncate catalogo-item-artista">
                        {m.artistas.join(', ')}
                      </span>
                    </div>
                    <span className="wave-time">{formatarDuracaoMs(m.duracaoMs)}</span>
                    <button
                      type="button"
                      className="mini-arrow-btn"
                      aria-label="Favoritar"
                      aria-pressed={favorita}
                      onClick={(e) => {
                        e.stopPropagation();
                        clicarFavorito(m);
                      }}
                    >
                      <Icon name={favorita ? 'heart-fill' : 'heart'} size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {musicaDetalhe && (
          <section className="surface-card catalogo-detalhe">
            <div className="catalogo-detalhe-topo">
              <img
                src={musicaDetalhe.albumCapaUrl || 'https://placehold.co/300x300/E8EFF7/1D4ED8?text=♪'}
                alt={musicaDetalhe.titulo}
                className="catalogo-capa"
              />

              <div className="catalogo-detalhe-info">
                <h2 className="section-heading catalogo-detalhe-titulo">
                  {musicaDetalhe.titulo}
                </h2>
                <p className="catalogo-detalhe-meta">
                  <strong>{musicaDetalhe.artistas.join(', ')}</strong>
                  {musicaDetalhe.albumTitulo && ` · ${musicaDetalhe.albumTitulo}`}
                  {` · ${formatarDataAlbum(musicaDetalhe.albumDataLancamento, musicaDetalhe.albumDataPrecisao)}`}
                </p>

                <div className="od-cluster">
                  {musicaDetalhe.generos.map((g) => (
                    <span key={g.id} className="genre-chip">
                      {g.nome}
                    </span>
                  ))}
                </div>

                <div className="catalogo-detalhe-acoes">
                  <button
                    type="button"
                    className="btn-primary catalogo-btn-acao"
                    onClick={() => selecionarMusica(musicaDetalhe, true)}
                  >
                    <Icon
                      name={musicaAtual?.id === musicaDetalhe.id && tocando ? 'pause' : 'play'}
                      size={14}
                    />
                    <span>
                      {musicaAtual?.id === musicaDetalhe.id && tocando ? 'Pausar' : 'Ouvir faixa'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary catalogo-btn-acao"
                    onClick={() => clicarFavorito(musicaDetalhe)}
                  >
                    <Icon name={ehFavorita(musicaDetalhe.id) ? 'heart-fill' : 'heart'} size={14} />
                    <span>{ehFavorita(musicaDetalhe.id) ? 'Favoritada' : 'Favoritar'}</span>
                  </button>
                </div>
              </div>
            </div>

            {musicaDetalhe.descricao && (
              <div className="catalogo-curiosidade">
                <span className="catalogo-curiosidade-label">História &amp; Curiosidades</span>
                <p className="catalogo-curiosidade-texto">{musicaDetalhe.descricao}</p>
              </div>
            )}

            <div className="catalogo-letra-bloco">
              <div className="catalogo-letra-topo">
                <h3 className="catalogo-letra-titulo">Letra</h3>

                {letraAtual && (letraAtual.letraOriginal || letraAtual.linhasSincronizadas.length > 0) && (
                  <button
                    type="button"
                    className="btn-secondary catalogo-btn-traduzir"
                    disabled={carregandoTraducao}
                    onClick={clicarTraduzir}
                  >
                    {carregandoTraducao
                      ? 'Traduzindo...'
                      : mostrarTraducao
                        ? 'Ver original'
                        : 'Traduzir'}
                  </button>
                )}
              </div>

              {carregandoLetra ? (
                <p className="catalogo-letra-aviso">Buscando letra sincronizada...</p>
              ) : !letraAtual ? (
                <p className="catalogo-letra-aviso">Letra não disponível para esta faixa.</p>
              ) : mostrarTraducao && letraAtual.traducaoPortugues ? (
                <div className="catalogo-letra-texto">{letraAtual.traducaoPortugues}</div>
              ) : letraAtual.linhasSincronizadas.length > 0 ? (
                <div className="catalogo-letra-lista">
                  {letraAtual.linhasSincronizadas.map((linha, idx) => {
                    const ativa = musicaAtual?.id === musicaDetalhe.id && idx === indiceVersoAtivo;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`catalogo-verso-btn ${ativa ? 'is-active' : ''}`}
                        onClick={() => irParaTempo(linha.tempoSegundos)}
                      >
                        <span className="wave-time catalogo-verso-tempo">
                          {linha.tempoFormatado}
                        </span>
                        <span>{linha.texto || '♪'}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="catalogo-letra-texto">{letraAtual.letraOriginal}</div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}