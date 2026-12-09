import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { PaginaBase } from './components/PaginaBase';
import { RotaProtegida } from './components/RotaProtegida';
import { useAuth } from './contexts/AuthContext';
import { useCatalogo } from './contexts/CatalogoContext';
import { ArtistasPage } from './pages/Artistas/Artistas';
import { CatalogoPage } from './pages/CatalogoPage';
import { GestaoPage } from './pages/GestaoPage';
import { HomePage } from './pages/Home/Home';
import { ImportarPage } from './pages/ImportarPage';
import { LoginPage } from './pages/LoginPage';
import { PerfilPage } from './pages/PerfilPage';

export function App() {
  const { usuario } = useAuth();
  const {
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
  } = useCatalogo();

  const location = useLocation();
  const navigate = useNavigate();
  const origemPosLogin = (location.state as { origem?: string } | null)?.origem || '/';

  return (
    <Routes>
      <Route
        path="/login"
        element={
          usuario ? (
            <Navigate to={origemPosLogin} replace />
          ) : (
            <LoginPage
              onLoginSucesso={() => {
                notificar('Login realizado com sucesso!');
                navigate(origemPosLogin, { replace: true });
              }}
              onVoltar={() => navigate('/')}
            />
          )
        }
      />

      <Route element={<PaginaBase />}>
        <Route
          path="/"
          element={
            <HomePage
              musicas={musicas}
              generos={generos}
              onAbrirMusica={abrirMusicaNoCatalogo}
              onSelecionarArtista={selecionarArtistaNoCatalogo}
              onNotificar={notificar}
              onPedirLogin={() => navigate('/login')}
            />
          }
        />

        <Route
          path="/artistas"
          element={
            <ArtistasPage
              musicas={musicas}
              onSelecionarArtista={selecionarArtistaNoCatalogo}
            />
          }
        />

        <Route
          path="/catalogo"
          element={
            <CatalogoPage
              musicas={musicas}
              generos={generos}
              buscaGlobal={buscaGlobal}
              somenteFavoritas={somenteFavoritas}
              artistaFiltro={artistaFiltro}
              musicaInicialId={musicaAbertaId}
              onSelecionarMusicaId={setMusicaAbertaId}
              onLimparFiltrosGlobais={() => {
                setBuscaGlobal('');
                setSomenteFavoritas(false);
                setArtistaFiltro(null);
              }}
              onNotificar={notificar}
              onPedirLogin={() => navigate('/login')}
            />
          }
        />

        <Route
          path="/perfil"
          element={
            <RotaProtegida>
              <PerfilPage
                onAbrirMusica={abrirMusicaNoCatalogo}
                onNotificar={notificar}
              />
            </RotaProtegida>
          }
        />

        <Route
          path="/importar"
          element={
            <RotaProtegida somenteAdmin>
              <ImportarPage
                musicasExistentes={musicas}
                generos={generos}
                onMusicaImportada={carregarDados}
                onNotificar={notificar}
              />
            </RotaProtegida>
          }
        />

        <Route
          path="/gestao"
          element={
            <RotaProtegida somenteAdmin>
              <GestaoPage
                musicas={musicas}
                generos={generos}
                onRecarregarTudo={carregarDados}
                onNotificar={notificar}
              />
            </RotaProtegida>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
