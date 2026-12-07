import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import './components/PaginaBase.css';
import { PlayerBar } from './components/PlayerBar';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { useAuth } from './contexts/AuthContext';
import { ArtistasPage } from './pages/Artistas/Artistas';
import { CatalogoPage } from './pages/CatalogoPage';
import { GestaoPage } from './pages/GestaoPage';
import { HomePage } from './pages/Home/Home';
import { ImportarPage } from './pages/ImportarPage';
import { LoginPage } from './pages/LoginPage';
import { PerfilPage } from './pages/PerfilPage';
import { generoService } from './services/generoService';
import { musicaService } from './services/musicaService';
import type { Genero, Musica } from './types/musica';
import type { PaginaId } from './types/navegacao';

export function App() {
  const { usuario, ehAdmin, logout } = useAuth();

  const [pagina, setPagina] = useState<PaginaId>('home');
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);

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
    try {
      const [paginacao, listaGeneros] = await Promise.all([
        musicaService.listar({ pagina: 1, tamanhoPagina: 100 }),
        generoService.listar(),
      ]);
      setMusicas(paginacao.itens);
      setGeneros(listaGeneros);
    } catch {
      notificar('Não foi possível conectar à API em https://localhost:7071.');
    }
  }, [notificar]);

  useEffect(() => {
    let cancelado = false;

    async function inicializar() {
      try {
        const [paginacao, listaGeneros] = await Promise.all([
          musicaService.listar({ pagina: 1, tamanhoPagina: 100 }),
          generoService.listar(),
        ]);
        if (!cancelado) {
          setMusicas(paginacao.itens);
          setGeneros(listaGeneros);
        }
      } catch {
        if (!cancelado) {
          notificar('Não foi possível conectar à API em https://localhost:7071.');
        }
      }
    }

    inicializar();
    return () => {
      cancelado = true;
    };
  }, [notificar]);

  function navegar(destino: PaginaId) {
    if ((destino === 'importar' || destino === 'gestao') && !ehAdmin) {
      notificar('Acesso restrito a administradores.');
      return;
    }
    if (destino === 'perfil' && !usuario) {
      setPagina('login');
      return;
    }
    if (destino !== 'catalogo') {
      setSomenteFavoritas(false);
    }
    setPagina(destino);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function abrirMusicaNoCatalogo(musicaId: number) {
    setMusicaAbertaId(musicaId);
    setSomenteFavoritas(false);
    setArtistaFiltro(null);
    setPagina('catalogo');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function aoMudarBusca(valor: string) {
    setBuscaGlobal(valor);
    if (valor.trim() && pagina !== 'catalogo') {
      setPagina('catalogo');
    }
  }

  function aoAlternarFavoritasHeader() {
    if (!usuario) {
      notificar('Faça login para ver suas favoritas.');
      setPagina('login');
      return;
    }
    if (pagina === 'catalogo' && somenteFavoritas) {
      setSomenteFavoritas(false);
    } else {
      setSomenteFavoritas(true);
      setPagina('catalogo');
    }
  }

  if (pagina === 'login') {
    return (
      <>
        <LoginPage
          onLoginSucesso={() => {
            notificar('Login realizado com sucesso!');
            setPagina('home');
          }}
          onVoltar={() => setPagina('home')}
        />
        <Toast mensagens={toasts} />
      </>
    );
  }

  return (
    <div className="app-frame">
      <Sidebar
        paginaAtual={pagina}
        abertaMobile={menuMobileAberto}
        onFecharMobile={() => setMenuMobileAberto(false)}
        onNavegar={navegar}
        onSair={() => {
          logout();
          setSomenteFavoritas(false);
          setPagina('home');
          notificar('Você saiu da sua conta.');
        }}
      />

      <div className="main-stage">
        <Header
          buscaGlobal={buscaGlobal}
          somenteFavoritasAtivo={pagina === 'catalogo' && somenteFavoritas}
          onMudarBusca={aoMudarBusca}
          onAbrirMenuMobile={() => setMenuMobileAberto(true)}
          onNavegar={navegar}
          onAlternarFavoritas={aoAlternarFavoritasHeader}
        />

        <main className="od-stack">
          {pagina === 'home' && (
            <HomePage
              musicas={musicas}
              generos={generos}
              onAbrirMusica={abrirMusicaNoCatalogo}
              onNotificar={notificar}
              onPedirLogin={() => setPagina('login')}
            />
          )}

          {pagina === 'artistas' && (
            <ArtistasPage
              musicas={musicas}
              onSelecionarArtista={(nome) => {
                setArtistaFiltro(nome);
                setSomenteFavoritas(false);
                setPagina('catalogo');
              }}
            />
          )}

          {pagina === 'catalogo' && (
            <CatalogoPage
              musicas={musicas}
              generos={generos}
              buscaGlobal={buscaGlobal}
              somenteFavoritas={somenteFavoritas}
              artistaFiltro={artistaFiltro}
              musicaInicialId={musicaAbertaId}
              onLimparArtistasFiltro={() => setArtistaFiltro(null)}
              onNotificar={notificar}
              onPedirLogin={() => setPagina('login')}
            />
          )}

          {pagina === 'perfil' && (
            <PerfilPage
              onAbrirMusica={abrirMusicaNoCatalogo}
              onNotificar={notificar}
            />
          )}

          {pagina === 'importar' && (
            <ImportarPage
              musicasExistentes={musicas}
              generos={generos}
              onMusicaImportada={carregarDados}
              onNotificar={notificar}
            />
          )}

          {pagina === 'gestao' && (
            <GestaoPage
              musicas={musicas}
              generos={generos}
              onRecarregarTudo={carregarDados}
              onNotificar={notificar}
            />
          )}
        </main>
      </div>

      <PlayerBar
        onAbrirLetra={abrirMusicaNoCatalogo}
        onNotificar={notificar}
        onPedirLogin={() => setPagina('login')}
      />

      <Toast mensagens={toasts} />
    </div>
  );
}

export default App;
