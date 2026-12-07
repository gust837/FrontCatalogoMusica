import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import './components/PaginaBase.css';
import { PlayerBar } from './components/PlayerBar';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { useAuth } from './contexts/AuthContext';
import { ArtistasPage } from './pages/Artistas/Artistas';
import { HomePage } from './pages/Home/Home';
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

  function notificar(texto: string) {
    const id = Date.now() + Math.random();
    setToasts((atual) => [...atual, { id, texto }]);
    window.setTimeout(() => {
      setToasts((atual) => atual.filter((t) => t.id !== id));
    }, 3200);
  }

  async function carregarDados() {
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
  }

  useEffect(() => {
    carregarDados();
  }, []);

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
        <div className="surface-card" style={{ maxWidth: 420, margin: '80px auto', padding: 24 }}>
          <h2 className="section-heading">Login</h2>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 16px' }}>
            Página de login aguardando o git pull do grupo.
          </p>
          <button type="button" className="btn-primary" style={{ padding: '8px 16px' }} onClick={() => setPagina('home')}>
            Voltar para o Início
          </button>
        </div>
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
            <div className="surface-card" style={{ padding: 24 }}>
              <h2 className="section-heading">Catálogo &amp; Letras</h2>
              <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
                Aguardando a página CatalogoPage do grupo.
                {artistaFiltro && ` Filtro selecionado: ${artistaFiltro}.`}
                {musicaAbertaId && ` Música aberta: #${musicaAbertaId}.`}
              </p>
            </div>
          )}

          {(pagina === 'perfil' || pagina === 'importar' || pagina === 'gestao') && (
            <div className="surface-card" style={{ padding: 24 }}>
              <p style={{ color: 'var(--text-muted)' }}>
                Página "{pagina}" aguardando o git pull do grupo.
              </p>
            </div>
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