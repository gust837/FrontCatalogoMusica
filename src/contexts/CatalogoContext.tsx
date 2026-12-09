import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Toast } from '../components/Toast';
import { API_ORIGIN } from '../services/api';
import { generoService } from '../services/generoService';
import { musicaService } from '../services/musicaService';
import type { Genero, Musica } from '../types/musica';

interface CatalogoContextData {
  musicas: Musica[];
  generos: Genero[];
  buscaGlobal: string;
  somenteFavoritas: boolean;
  artistaFiltro: string | null;
  musicaAbertaId: number | null;
  setBuscaGlobal: (valor: string) => void;
  setSomenteFavoritas: (valor: boolean) => void;
  setArtistaFiltro: (nome: string | null) => void;
  setMusicaAbertaId: (id: number | null) => void;
  carregarDados: () => Promise<void>;
  notificar: (texto: string) => void;
  abrirMusicaNoCatalogo: (musicaId: number) => void;
  selecionarArtistaNoCatalogo: (nome: string) => void;
}

const CatalogoContext = createContext<CatalogoContextData | null>(null);

export function CatalogoProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [musicas, setMusicas] = useState<Musica[]>([]);
  const [generos, setGeneros] = useState<Genero[]>([]);
  const [buscaGlobal, setBuscaGlobal] = useState('');
  const [somenteFavoritas, setSomenteFavoritas] = useState(false);
  const [artistaFiltro, setArtistaFiltro] = useState<string | null>(null);
  const [musicaAbertaId, setMusicaAbertaId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<{ id: number; texto: string }[]>([]);

  const notificar = useCallback((texto: string) => {
    const id = Date.now() + Math.random();
    setToasts((atual) => [...atual, { id, texto }]);
    window.setTimeout(() => {
      setToasts((atual) => atual.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const carregarDados = useCallback(async () => {
    const [resMusicas, resGeneros] = await Promise.allSettled([
      musicaService.listar({ pagina: 1, tamanhoPagina: 100 }),
      generoService.listar(),
    ]);

    if (resMusicas.status === 'fulfilled') {
      setMusicas(resMusicas.value.itens);
    }
    if (resGeneros.status === 'fulfilled') {
      setGeneros(resGeneros.value);
    }
    if (resMusicas.status === 'rejected' && resGeneros.status === 'rejected') {
      notificar(`Não foi possível conectar à API em ${API_ORIGIN}.`);
    }
  }, [notificar]);

  useEffect(() => {
    let cancelado = false;

    async function inicializar() {
      const [resMusicas, resGeneros] = await Promise.allSettled([
        musicaService.listar({ pagina: 1, tamanhoPagina: 100 }),
        generoService.listar(),
      ]);

      if (cancelado) return;

      if (resMusicas.status === 'fulfilled') {
        setMusicas(resMusicas.value.itens);
      }
      if (resGeneros.status === 'fulfilled') {
        setGeneros(resGeneros.value);
      }
      if (resMusicas.status === 'rejected' && resGeneros.status === 'rejected') {
        notificar(`Não foi possível conectar à API em ${API_ORIGIN}.`);
      }
    }

    inicializar();
    return () => {
      cancelado = true;
    };
  }, [notificar]);

  const abrirMusicaNoCatalogo = useCallback(
    (musicaId: number) => {
      setMusicaAbertaId(musicaId);
      setSomenteFavoritas(false);
      setArtistaFiltro(null);
      navigate('/catalogo');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const selecionarArtistaNoCatalogo = useCallback(
    (nome: string) => {
      setMusicaAbertaId(null);
      setArtistaFiltro(nome);
      setSomenteFavoritas(false);
      navigate('/catalogo');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  return (
    <CatalogoContext.Provider
      value={{
        musicas,
        generos,
        buscaGlobal,
        somenteFavoritas,
        artistaFiltro,
        musicaAbertaId,
        setBuscaGlobal,
        setSomenteFavoritas,
        setArtistaFiltro,
        setMusicaAbertaId,
        carregarDados,
        notificar,
        abrirMusicaNoCatalogo,
        selecionarArtistaNoCatalogo,
      }}
    >
      {children}
      <Toast mensagens={toasts} />
    </CatalogoContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalogo(): CatalogoContextData {
  const ctx = useContext(CatalogoContext);
  if (!ctx) {
    throw new Error('useCatalogo deve ser usado dentro de <CatalogoProvider>.');
  }
  return ctx;
}
