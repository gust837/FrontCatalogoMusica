import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { TOKEN_STORAGE_KEY } from '../services/api';
import { authService } from '../services/authService';
import { favoritoService } from '../services/favoritoService';
import { usuarioService } from '../services/usuarioService';
import type { Usuario } from '../types/usuario';

interface AuthContextData {
  usuario: Usuario | null;
  carregandoAuth: boolean;
  favoritosIds: number[];
  ehAdmin: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
  recarregarPerfil: () => Promise<void>;
  atualizarFotoLocal: (fotoUrl: string | null) => void;
  ehFavorita: (musicaId: number) => boolean;
  alternarFavorito: (musicaId: number) => Promise<'adicionado' | 'removido' | 'nao-logado'>;
}

const AuthContext = createContext<AuthContextData | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [favoritosIds, setFavoritosIds] = useState<number[]>([]);
  const [carregandoAuth, setCarregandoAuth] = useState(true);

  useEffect(() => {
    let cancelado = false;

    async function carregarSessao() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        if (!cancelado) setCarregandoAuth(false);
        return;
      }

      try {
        const [perfil, ids] = await Promise.all([
          usuarioService.obterMeuPerfil(),
          favoritoService.listarIds(),
        ]);
        if (!cancelado) {
          setUsuario(perfil);
          setFavoritosIds(ids);
        }
      } catch {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      } finally {
        if (!cancelado) setCarregandoAuth(false);
      }
    }

    carregarSessao();
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    const aoExpirarSessao = () => {
      setUsuario(null);
      setFavoritosIds([]);
    };

    window.addEventListener('auth:expirado', aoExpirarSessao);
    return () => {
      window.removeEventListener('auth:expirado', aoExpirarSessao);
    };
  }, []);

  const login = useCallback(async (email: string, senha: string) => {
    const resposta = await authService.login(email, senha);
    localStorage.setItem(TOKEN_STORAGE_KEY, resposta.token);
    setUsuario(resposta.usuario);

    try {
      const ids = await favoritoService.listarIds();
      setFavoritosIds(ids);
    } catch {
      setFavoritosIds([]);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUsuario(null);
    setFavoritosIds([]);
  }, []);

  const recarregarPerfil = useCallback(async () => {
    const perfil = await usuarioService.obterMeuPerfil();
    setUsuario(perfil);
  }, []);

  const atualizarFotoLocal = useCallback((fotoUrl: string | null) => {
    setUsuario((atual) => (atual ? { ...atual, fotoUrl } : null));
  }, []);

  const ehFavorita = useCallback(
    (musicaId: number) => favoritosIds.includes(musicaId),
    [favoritosIds]
  );

  const alternarFavorito = useCallback(
    async (musicaId: number): Promise<'adicionado' | 'removido' | 'nao-logado'> => {
      if (!usuario) return 'nao-logado';

      const jaEsta = favoritosIds.includes(musicaId);

      // Atualização otimista para resposta imediata na interface
      setFavoritosIds((prev) =>
        jaEsta ? prev.filter((id) => id !== musicaId) : [musicaId, ...prev]
      );

      try {
        if (jaEsta) {
          await favoritoService.remover(musicaId);
          return 'removido';
        } else {
          await favoritoService.adicionar(musicaId);
          return 'adicionado';
        }
      } catch (err) {
        // Reverte caso a requisição falhe
        setFavoritosIds((prev) =>
          jaEsta ? [musicaId, ...prev] : prev.filter((id) => id !== musicaId)
        );
        throw err;
      }
    },
    [usuario, favoritosIds]
  );

  return (
    <AuthContext.Provider
      value={{
        usuario,
        carregandoAuth,
        favoritosIds,
        ehAdmin: usuario?.perfil === 'ADMIN',
        login,
        logout,
        recarregarPerfil,
        atualizarFotoLocal,
        ehFavorita,
        alternarFavorito,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextData {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}