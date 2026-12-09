import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCatalogo } from '../contexts/CatalogoContext';
import type { PaginaId } from '../types/navegacao';
import { Header } from './Header';
import '../styles/paginaBase.css';
import { PlayerBar } from './PlayerBar';
import { Sidebar } from './Sidebar';

const ROTAS_POR_PAGINA: Record<PaginaId, string> = {
  home: '/',
  catalogo: '/catalogo',
  artistas: '/artistas',
  perfil: '/perfil',
  importar: '/importar',
  gestao: '/gestao',
  login: '/login',
};

function obterPaginaPeloCaminho(pathname: string): PaginaId {
  if (pathname.startsWith('/catalogo')) return 'catalogo';
  if (pathname.startsWith('/artistas')) return 'artistas';
  if (pathname.startsWith('/perfil')) return 'perfil';
  if (pathname.startsWith('/importar')) return 'importar';
  if (pathname.startsWith('/gestao')) return 'gestao';
  if (pathname.startsWith('/login')) return 'login';
  return 'home';
}

export function PaginaBase() {
  const navigate = useNavigate();
  const location = useLocation();
  const { usuario, ehAdmin, logout } = useAuth();
  const {
    buscaGlobal,
    setBuscaGlobal,
    somenteFavoritas,
    setSomenteFavoritas,
    setMusicaAbertaId,
    notificar,
    abrirMusicaNoCatalogo,
  } = useCatalogo();

  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const paginaAtual = obterPaginaPeloCaminho(location.pathname);

  function navegar(destino: PaginaId) {
    if ((destino === 'importar' || destino === 'gestao') && !ehAdmin) {
      notificar('Acesso restrito a administradores.');
      return;
    }
    if (destino === 'perfil' && !usuario) {
      navigate('/login', { state: { origem: '/perfil' } });
      return;
    }
    if (destino === 'catalogo') {
      setMusicaAbertaId(null);
    } else {
      setSomenteFavoritas(false);
    }
    navigate(ROTAS_POR_PAGINA[destino]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function aoMudarBusca(valor: string) {
    setBuscaGlobal(valor);
    setMusicaAbertaId(null);
    if (valor.trim() && paginaAtual !== 'catalogo') {
      navigate('/catalogo');
    }
  }

  function aoAlternarFavoritasHeader() {
    if (!usuario) {
      notificar('Faça login para ver suas favoritas.');
      navigate('/login', { state: { origem: '/catalogo' } });
      return;
    }
    setMusicaAbertaId(null);
    if (paginaAtual === 'catalogo' && somenteFavoritas) {
      setSomenteFavoritas(false);
    } else {
      setSomenteFavoritas(true);
      navigate('/catalogo');
    }
  }

  return (
    <div className="app-frame">
      <Sidebar
        paginaAtual={paginaAtual}
        abertaMobile={menuMobileAberto}
        onFecharMobile={() => setMenuMobileAberto(false)}
        onNavegar={navegar}
        onSair={() => {
          logout();
          setSomenteFavoritas(false);
          navigate('/');
          notificar('Você saiu da sua conta.');
        }}
      />

      <div className="main-stage">
        <Header
          buscaGlobal={buscaGlobal}
          somenteFavoritasAtivo={paginaAtual === 'catalogo' && somenteFavoritas}
          onMudarBusca={aoMudarBusca}
          onAbrirMenuMobile={() => setMenuMobileAberto(true)}
          onNavegar={navegar}
          onAlternarFavoritas={aoAlternarFavoritasHeader}
        />

        <main className="od-stack">
          <Outlet />
        </main>
      </div>

      <PlayerBar
        onAbrirLetra={abrirMusicaNoCatalogo}
        onNotificar={notificar}
        onPedirLogin={() => navigate('/login')}
      />
    </div>
  );
}