import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import type { PaginaId } from "../types/navegacao";
import { resolverFotoUrl } from "../services/api";
import { Icon } from "./Icons";
import { obterIniciais } from "../utils/formatadores";

interface HeaderProps {
    buscaGlobal: string;
    somenteFavoritasAtivo: boolean;
    onMudarBusca: (valor: string) => void;
    onAbrirMenuMobile: () => void;
    onNavegar: (pagina: PaginaId) => void;
    onAlternarFavoritas: () => void;
}

export function Header({
    buscaGlobal,
    somenteFavoritasAtivo,
    onMudarBusca,
    onAbrirMenuMobile,
    onNavegar,
    onAlternarFavoritas,
}: HeaderProps) {
    const { usuario } = useAuth();
    const [buscaFlutuanteAberta, setBuscaFlutuanteAberta] = useState(false);

    const fotoPerfil = resolverFotoUrl(usuario?.fotoUrl);

    useEffect(() => {
        const aoRolar = () => {
            const rolou = window.scrollY > 90;
            document.body.classList.toggle('is-scrolled', rolou)
            if (!rolou) setBuscaFlutuanteAberta(false);
        };

        window.addEventListener('scroll', aoRolar, { passive: true });
        aoRolar();
        return () => {
            window.removeEventListener('scroll', aoRolar);
            document.body.classList.remove('is-scroled');
        };
    }, []);

    return (
        <>
            <header className="stage-header">
                <div className="header-left-group">
                    <button type="button" className="mobile-menu-btn" aria-label="Abrir menu lateral" onClick={onAbrirMenuMobile}>
                        <Icon name="menu" size={20} />
                    </button>

                    <div className="search-pill-wrap">
                        <label htmlFor="globalSearchInput" className="sr-only">Buscar música, artista ou álbum</label>
                        <input id="globalSearchInput" type="search" className="search-pill-input" placeholder="Buscar por música, artista ou álbum..." autoComplete="off" value={buscaGlobal} onChange={(e) => onMudarBusca(e.target.value)} />
                        {buscaGlobal ? (
                            <button type="button" className="search-pill-clear" aria-label="Limpar busca" onClick={() => onMudarBusca('')}>
                                <Icon name="close" size={14} />
                            </button>
                        ) : (
                            <span className="search-pill-icon" aria-hidden="true">
                                <Icon name="search" size={17} />
                            </span>
                        )}
                    </div>
                </div>

                <div className="header-actions">
                    <button type="button" className="user-chip-btn" title={usuario ? 'Abrir meu perfil' : 'Fazer login'} onClick={() => onNavegar(usuario ? 'perfil' : 'login')}>
                        <span className="user-avatar-circle" style={{ overflow: 'hidden' }}>
                            {fotoPerfil ? (
                                <img src={fotoPerfil} alt={usuario?.nome ?? 'Avatar'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                usuario ? obterIniciais(usuario.nome) : '?'
                            )}
                        </span>
                        <span className="user-chip-text">
                            <span className="user-chip-name">
                                {usuario ? usuario.nome : 'Visitante'}
                            </span>
                            <span className="user-chip-badge">
                                {usuario ? usuario.perfil : 'Entrar'}
                            </span>
                        </span>
                    </button>

                    <button type="button" className="header-circle-btn" aria-label="Ver favoritas" aria-pressed={somenteFavoritasAtivo} title="Minhas favoritas" onClick={onAlternarFavoritas}>
                        <Icon name={somenteFavoritasAtivo ? 'heart-fill' : 'heart'} size={18} />
                    </button>
                </div>
            </header>

            <div className="floating-search-dock" aria-label="Busca rápida">
                <div className="floating-search-popover" hidden={!buscaFlutuanteAberta}>
                    <div className="floating-search-field">
                        <input type="search" className="search-pill-input" placeholder="Buscar por música, artista ou álbum..." autoComplete="off" value={buscaGlobal} onChange={(e) => onMudarBusca(e.target.value)} />
                        {buscaGlobal ? (
                            <button type="button" className="search-pill-clear" aria-label="Limpar busca" onClick={() => onMudarBusca('')}>
                                <Icon name="close" size={14} />
                            </button>
                        ) : (
                            <span className="search-pill-icon" aria-hidden="true">
                                <Icon name="search" size={16}/>
                            </span>
                        )}
                    </div>
                </div>

                <button type="button" className="floating-search-fab" aria-expanded={buscaFlutuanteAberta} aria-label="Abrir busca" title="Buscar no catálogo" onClick={() => setBuscaFlutuanteAberta((v) => !v)}>
                    <Icon name="search" size={20}/>
                    {buscaGlobal && <span className="floating-search-dot" aria-hidden="true"/>}
                </button>
            </div>
        </>
    );
}