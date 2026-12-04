import { useEffect, useRef, useState } from 'react';
import { api } from './services/api';
import type { LetraResposta, Musica, PaginacaoMusicas } from './types/musica';

export function App() {
  const [musicas, setMusicas] = useState<Musica[]>([]);
  const [musicaSelecionada, setMusicaSelecionada] = useState<Musica | null>(null);
  const [letra, setLetra] = useState<LetraResposta | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [carregandoTraducao, setCarregandoTraducao] = useState(false);
  const [mostrarTraducao, setMostrarTraducao] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [tempoAtual, setTempoAtual] = useState(0);

  const playerRef = useRef<any>(null);

  useEffect(() => {
    api.get<PaginacaoMusicas>('/Musica').then((res) => {
      setMusicas(res.data.itens);
    });

    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  }, []);

  useEffect(() => {
    if (!letra?.youtubeVideoId) return;

    const criarPlayer = () => {
      if (!window.YT?.Player || !letra?.youtubeVideoId) return;
      if (playerRef.current) {
        playerRef.current.destroy();
      }

      playerRef.current = new window.YT.Player('yt-player', {
        height: '200',
        width: '360',
        videoId: letra.youtubeVideoId,
        playerVars: { autoplay: 0 },
        events: {
          onStateChange: (event: any) => {
            setTocando(event.data === 1);
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      criarPlayer();
    } else {
      window.onYouTubeIframeAPIReady = criarPlayer;
    }
  }, [letra?.youtubeVideoId]);

  useEffect(() => {
    const intervalo = setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        setTempoAtual(playerRef.current.getCurrentTime());
      }
    }, 100);

    return () => clearInterval(intervalo);
  }, []);

  async function selecionarMusica(musica: Musica) {
    setMusicaSelecionada(musica);
    setCarregando(true);
    setMostrarTraducao(false);
    setTocando(false);
    setTempoAtual(0);
    try {
      const res = await api.get<LetraResposta>(`/Musica/${musica.id}/letra`);
      setLetra(res.data);
    } catch {
      alert('Letra não encontrada para esta música.');
      setLetra(null);
    } finally {
      setCarregando(false);
    }
  }

  function alternarPlayPause() {
    if (!playerRef.current) return;
    if (tocando) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }

  async function alternarTraducao() {
    if (!letra) return;

    if (mostrarTraducao) {
      setMostrarTraducao(false);
      return;
    }

    if (letra.traducaoPortugues) {
      setMostrarTraducao(true);
      return;
    }

    setCarregandoTraducao(true);
    try {
      const res = await api.get<{ traducaoPortugues: string | null }>(`/Musica/${letra.musicaId}/traducao`);
      if (!res.data.traducaoPortugues) {
        alert('Esta música já está 100% em português!');
        return;
      }
      setLetra({ ...letra, traducaoPortugues: res.data.traducaoPortugues });
      setMostrarTraducao(true);
    } finally {
      setCarregandoTraducao(false);
    }
  }

  let indiceAtivo = -1;
  if (letra) {
    for (let i = 0; i < letra.linhasSincronizadas.length; i++) {
      if (tempoAtual >= letra.linhasSincronizadas[i].tempoSegundos) {
        indiceAtivo = i;
      } else {
        break;
      }
    }
  }

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif', maxWidth: 900, margin: '0 auto' }}>
      <h1>Catálogo de Músicas</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        {musicas.map((m) => (
          <div
            key={m.id}
            onClick={() => selecionarMusica(m)}
            style={{
              border: musicaSelecionada?.id === m.id ? '2px solid #1db954' : '1px solid #333',
              borderRadius: 12,
              padding: 12,
              cursor: 'pointer',
              textAlign: 'left',
              background: '#181818'
            }}
          >
            <img
              src={m.albumCapaUrl || 'https://placehold.co/300x300/222/fff?text=Sem+Capa'}
              alt={m.titulo}
              style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 8, marginBottom: 8 }}
            />
            <h3 style={{ margin: '4px 0', fontSize: 16 }}>{m.titulo}</h3>
            <p style={{ margin: 0, fontSize: 14, color: '#aaa' }}>{m.artistas.join(', ')}</p>
            {m.albumTitulo && (
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#777' }}>💿 {m.albumTitulo}</p>
            )}
          </div>
        ))}
      </div>

      {musicaSelecionada && (
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', background: '#181818', padding: 20, borderRadius: 12, marginBottom: 24, textAlign: 'left' }}>
          <img
            src={musicaSelecionada.albumCapaUrl || 'https://placehold.co/300x300/222/fff?text=Sem+Capa'}
            alt={musicaSelecionada.titulo}
            style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 8 }}
          />
          <div>
            <h2 style={{ margin: '0 0 6px' }}>{musicaSelecionada.titulo}</h2>
            <p style={{ margin: '0 0 6px', color: '#ccc' }}>
              <strong>Artista:</strong> {musicaSelecionada.artistas.join(', ')}
            </p>
            {musicaSelecionada.albumTitulo && (
              <p style={{ margin: '0 0 6px', color: '#ccc' }}>
                <strong>Álbum:</strong> {musicaSelecionada.albumTitulo}{' '}
                {musicaSelecionada.albumDataLancamento && `(${musicaSelecionada.albumDataLancamento.substring(0, 4)})`}
              </p>
            )}
            {musicaSelecionada.descricao && (
              <p style={{ margin: '8px 0 0', color: '#aaa', fontStyle: 'italic' }}>
                💡 <strong>Curiosidade / Sobre a faixa:</strong> {musicaSelecionada.descricao}
              </p>
            )}
          </div>
        </div>
      )}

      {carregando && <p>Carregando música e letra...</p>}

      {letra && (
        <div>
          <h2>{letra.titulo} - {letra.artista}</h2>

          <div id="yt-player" style={{ marginBottom: 16 }}></div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginBottom: 16 }}>
            <button
              onClick={alternarPlayPause}
              style={{ padding: '10px 20px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {tocando ? '⏸ Pausar Música' : '▶ Iniciar Música'}
            </button>

            <button
              onClick={alternarTraducao}
              disabled={carregandoTraducao}
              style={{ padding: '10px 20px', cursor: 'pointer' }}
            >
              {carregandoTraducao
                ? 'Traduzindo com Gemini...'
                : mostrarTraducao
                  ? 'Ver Letra Original Sincronizada'
                  : 'Ver Tradução em Português'}
            </button>
          </div>

          {mostrarTraducao ? (
            <div style={{ whiteSpace: 'pre-line', lineHeight: 1.8, textAlign: 'left', padding: 16 }}>
              {letra.traducaoPortugues}
            </div>
          ) : (
            <div style={{ textAlign: 'left', padding: 16 }}>
              {letra.linhasSincronizadas.map((linha, index) => {
                const ativa = index === indiceAtivo;
                return (
                  <p
                    key={index}
                    style={{
                      fontWeight: ativa ? 'bold' : 'normal',
                      fontSize: ativa ? '20px' : '16px',
                      color: ativa ? '#1db954' : '#888',
                      transition: 'all 0.2s',
                      margin: '8px 0'
                    }}
                  >
                    {linha.texto}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;