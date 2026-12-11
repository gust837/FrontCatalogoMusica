import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { musicaService } from '../services/musicaService';
import type { LetraResposta, Musica } from '../types/musica';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: string | HTMLElement,
        config: {
          height: string;
          width: string;
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface PlayerContextData {
  musicaAtual: Musica | null;
  letraAtual: LetraResposta | null;
  carregandoLetra: boolean;
  tocando: boolean;
  duracaoSegundos: number;
  mostrarTraducao: boolean;
  carregandoTraducao: boolean;
  recentesIds: number[];
  selecionarMusica: (musica: Musica, iniciarAutomatico?: boolean) => Promise<void>;
  alternarPlayPause: () => void;
  irParaTempo: (segundos: number) => void;
  versoAnterior: () => void;
  proximoVerso: () => void;
  alternarTraducao: () => Promise<'ja-em-portugues' | 'ok' | 'erro'>;
  limparSeEstiverTocando: (musicaIds: number[]) => void;
}

interface PlayerProgressData {
  tempoAtual: number;
  indiceVersoAtivo: number;
}

const PlayerContext = createContext<PlayerContextData | null>(null);
const PlayerProgressContext = createContext<PlayerProgressData | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [musicaAtual, setMusicaAtual] = useState<Musica | null>(null);
  const [letraAtual, setLetraAtual] = useState<LetraResposta | null>(null);
  const [carregandoLetra, setCarregandoLetra] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [tempoAtual, setTempoAtual] = useState(0);
  const [mostrarTraducao, setMostrarTraducao] = useState(false);
  const [carregandoTraducao, setCarregandoTraducao] = useState(false);
  const [recentesIds, setRecentesIds] = useState<number[]>(() => {
    try {
      const salvo = localStorage.getItem('acervo_recentes');
      return salvo ? (JSON.parse(salvo) as number[]) : [];
    } catch {
      return [];
    }
  });

  const playerRef = useRef<YTPlayerInstance | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const autoPlayRef = useRef(false);
  const requisicaoLetraIdRef = useRef(0);
  const tempoAtualRef = useRef(0);
  const indiceVersoAtivoRef = useRef(-1);
  const idsFalhosRef = useRef<string[]>([]);
  const jaBuscouAlternativoRef = useRef(false);

  // Carrega o script da YouTube IFrame API uma única vez
  useEffect(() => {
    if (!window.YT && !document.getElementById('yt-iframe-script')) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-script';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    }
  }, []);

  // Recria (ou destrói) o player oculto sempre que mudar o youtubeVideoId
  useEffect(() => {
    const destruirPlayer = () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignora caso já tenha sido destruído
        }
        playerRef.current = null;
      }
      if (playerContainerRef.current) {
        playerContainerRef.current.innerHTML = '';
      }
    };

    const videoId = letraAtual?.youtubeVideoId;
    if (!videoId) {
      destruirPlayer();
      return;
    }

    const montarPlayer = () => {
      destruirPlayer();

      if (!window.YT?.Player || !playerContainerRef.current) return;

      const host = document.createElement('div');
      playerContainerRef.current.appendChild(host);

      playerRef.current = new window.YT.Player(host, {
        height: '200',
        width: '200',
        videoId,
        playerVars: {
          autoplay: autoPlayRef.current ? 1 : 0,
          controls: 0,
          enablejsapi: 1,
          playsinline: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (autoPlayRef.current) {
              e.target.playVideo();
            }
          },
          onStateChange: (e) => {
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            setTocando(e.data === 1);
            if (e.data === 0) setTempoAtual(0);
          },
          onError: (e) => {
            console.warn('[Player YouTube] Vídeo indisponível para embed:', videoId, 'código:', e.data);
            setTocando(false);

            if (!idsFalhosRef.current.includes(videoId)) {
              idsFalhosRef.current.push(videoId);
            }

            const candidatosLocais = (letraAtual?.youtubeCandidatos ?? []).filter(
              (id) => id && !idsFalhosRef.current.includes(id)
            );

            if (candidatosLocais.length > 0) {
              const proximoId = candidatosLocais[0];
              setLetraAtual((prev) =>
                prev ? { ...prev, youtubeVideoId: proximoId, youtubeCandidatos: candidatosLocais } : null
              );
              return;
            }

            const musicaIdAtual = letraAtual?.musicaId;
            if (musicaIdAtual && !jaBuscouAlternativoRef.current) {
              jaBuscouAlternativoRef.current = true;
              musicaService
                .obterAudioAlternativo(musicaIdAtual, idsFalhosRef.current)
                .then((novos) => {
                  const validos = novos.filter((id) => id && !idsFalhosRef.current.includes(id));
                  if (validos.length > 0) {
                    setLetraAtual((prev) =>
                      prev && prev.musicaId === musicaIdAtual
                        ? { ...prev, youtubeVideoId: validos[0], youtubeCandidatos: validos }
                        : prev
                    );
                  }
                })
                .catch(() => {});
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      montarPlayer();
    } else {
      window.onYouTubeIframeAPIReady = montarPlayer;
    }

    return () => {
      destruirPlayer();
    };
  }, [letraAtual?.youtubeVideoId, letraAtual?.musicaId, letraAtual?.youtubeCandidatos]);

  // Atualiza tempoAtual periodicamente enquanto a música está tocando
  useEffect(() => {
    if (!tocando) return;

    const intervalo = window.setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        setTempoAtual(playerRef.current.getCurrentTime());
      }
    }, 150);

    return () => window.clearInterval(intervalo);
  }, [tocando]);

  const duracaoSegundos = useMemo(() => {
    if (!musicaAtual) return 0;
    return Math.max(1, Math.round(musicaAtual.duracaoMs / 1000));
  }, [musicaAtual]);

  const indiceVersoAtivo = useMemo(() => {
    const linhas = letraAtual?.linhasSincronizadas ?? [];
    let ativo = -1;
    for (let i = 0; i < linhas.length; i++) {
      if (tempoAtual >= linhas[i].tempoSegundos) {
        ativo = i;
      } else {
        break;
      }
    }
    return ativo;
  }, [letraAtual, tempoAtual]);

  useEffect(() => {
    tempoAtualRef.current = tempoAtual;
    indiceVersoAtivoRef.current = indiceVersoAtivo;
  }, [tempoAtual, indiceVersoAtivo]);

  const alternarPlayPause = useCallback(() => {
    if (!playerRef.current) return;
    if (tocando) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [tocando]);

  const selecionarMusica = useCallback(
    async (musica: Musica, iniciarAutomatico = false) => {
      setRecentesIds((prev) => {
        const atualizados = [musica.id, ...prev.filter((id) => id !== musica.id)].slice(0, 8);
        try {
          localStorage.setItem('acervo_recentes', JSON.stringify(atualizados));
        } catch {
          // ignora erro de storage
        }
        return atualizados;
      });

      // Se já é a música carregada e o usuário clicou em Play, só alterna Play/Pause
      if (musicaAtual?.id === musica.id && letraAtual) {
        if (iniciarAutomatico) alternarPlayPause();
        return;
      }

      const reqId = ++requisicaoLetraIdRef.current;
      autoPlayRef.current = iniciarAutomatico;
      idsFalhosRef.current = [];
      jaBuscouAlternativoRef.current = false;
      setMusicaAtual(musica);
      setLetraAtual(null);
      setMostrarTraducao(false);
      setTocando(false);
      setTempoAtual(0);
      setCarregandoLetra(true);

      try {
        const dados = await musicaService.obterLetra(musica.id);
        if (requisicaoLetraIdRef.current === reqId) {
          setLetraAtual(dados);
        }
      } catch {
        if (requisicaoLetraIdRef.current === reqId) {
          setLetraAtual(null);
        }
      } finally {
        if (requisicaoLetraIdRef.current === reqId) {
          setCarregandoLetra(false);
        }
      }
    },
    [musicaAtual?.id, letraAtual, alternarPlayPause]
  );

  const irParaTempo = useCallback(
    (segundos: number) => {
      const alvo = Math.max(0, Math.min(duracaoSegundos, segundos));
      setTempoAtual(alvo);
      if (playerRef.current && typeof playerRef.current.seekTo === 'function') {
        playerRef.current.seekTo(alvo, true);
      }
    },
    [duracaoSegundos]
  );

  const versoAnterior = useCallback(() => {
    const linhas = letraAtual?.linhasSincronizadas ?? [];
    if (!linhas.length) {
      irParaTempo(Math.max(0, tempoAtualRef.current - 10));
      return;
    }
    const alvo = Math.max(0, indiceVersoAtivoRef.current - 1);
    irParaTempo(linhas[alvo].tempoSegundos);
  }, [letraAtual, irParaTempo]);

  const proximoVerso = useCallback(() => {
    const linhas = letraAtual?.linhasSincronizadas ?? [];
    if (!linhas.length) {
      irParaTempo(Math.min(duracaoSegundos, tempoAtualRef.current + 10));
      return;
    }
    const alvo = Math.min(linhas.length - 1, indiceVersoAtivoRef.current + 1);
    irParaTempo(linhas[alvo].tempoSegundos);
  }, [letraAtual, duracaoSegundos, irParaTempo]);

  const alternarTraducao = useCallback(async (): Promise<'ja-em-portugues' | 'ok' | 'erro'> => {
    if (!letraAtual) return 'erro';

    if (mostrarTraducao) {
      setMostrarTraducao(false);
      return 'ok';
    }

    if (letraAtual.traducaoPortugues) {
      setMostrarTraducao(true);
      return 'ok';
    }

    setCarregandoTraducao(true);
    try {
      const traducao = await musicaService.obterTraducao(letraAtual.musicaId);
      if (!traducao) return 'ja-em-portugues';
      setLetraAtual((prev) => (prev ? { ...prev, traducaoPortugues: traducao } : null));
      setMostrarTraducao(true);
      return 'ok';
    } catch {
      return 'erro';
    } finally {
      setCarregandoTraducao(false);
    }
  }, [letraAtual, mostrarTraducao]);

  const limparSeEstiverTocando = useCallback(
    (musicaIds: number[]) => {
      if (musicaIds.length === 0) return;

      setRecentesIds((prev) => {
        const filtrados = prev.filter((id) => !musicaIds.includes(id));
        try {
          localStorage.setItem('acervo_recentes', JSON.stringify(filtrados));
        } catch {
          // ignora erro de storage
        }
        return filtrados;
      });

      if (musicaAtual && musicaIds.includes(musicaAtual.id)) {
        requisicaoLetraIdRef.current++;
        autoPlayRef.current = false;
        if (playerRef.current) {
          try {
            playerRef.current.pauseVideo();
            playerRef.current.destroy();
          } catch {
            // ignora erro ao destruir player
          }
          playerRef.current = null;
        }
        if (playerContainerRef.current) {
          playerContainerRef.current.innerHTML = '';
        }
        setMusicaAtual(null);
        setLetraAtual(null);
        setTocando(false);
        setTempoAtual(0);
        setMostrarTraducao(false);
        setCarregandoLetra(false);
      }
    },
    [musicaAtual]
  );

  const playerValue = useMemo<PlayerContextData>(
    () => ({
      musicaAtual,
      letraAtual,
      carregandoLetra,
      tocando,
      duracaoSegundos,
      mostrarTraducao,
      carregandoTraducao,
      recentesIds,
      selecionarMusica,
      alternarPlayPause,
      irParaTempo,
      versoAnterior,
      proximoVerso,
      alternarTraducao,
      limparSeEstiverTocando,
    }),
    [
      musicaAtual,
      letraAtual,
      carregandoLetra,
      tocando,
      duracaoSegundos,
      mostrarTraducao,
      carregandoTraducao,
      recentesIds,
      selecionarMusica,
      alternarPlayPause,
      irParaTempo,
      versoAnterior,
      proximoVerso,
      alternarTraducao,
      limparSeEstiverTocando,
    ]
  );

  const progressValue = useMemo<PlayerProgressData>(
    () => ({ tempoAtual, indiceVersoAtivo }),
    [tempoAtual, indiceVersoAtivo]
  );

  return (
    <PlayerContext.Provider value={playerValue}>
      <PlayerProgressContext.Provider value={progressValue}>
        {children}

        {/* Container oculto do YouTube IFrame Player (tamanho mínimo 200x200 exigido pela API do YouTube) */}
        <div
          ref={playerContainerRef}
          aria-hidden="true"
          style={{
            position: 'fixed',
            width: 200,
            height: 200,
            left: '-9999px',
            top: 0,
            opacity: 0,
            pointerEvents: 'none',
          }}
        />
      </PlayerProgressContext.Provider>
    </PlayerContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayer(): PlayerContextData {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer deve ser usado dentro de <PlayerProvider>.');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePlayerProgress(): PlayerProgressData {
  const ctx = useContext(PlayerProgressContext);
  if (!ctx) throw new Error('usePlayerProgress deve ser usado dentro de <PlayerProvider>.');
  return ctx;
}