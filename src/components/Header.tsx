import { useEffect, useRef, useState } from "react";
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

    const globalInputRef = useRef<HTMLInputElement | null>(null);
    const floatingInputRef = useRef<HTMLInputElement | null>(null);
    const floatingDockRef = useRef<HTMLDivElement | null>(null);

    const fotoPerfil = resolverFotoUrl(usuario?.fotoUrl);

    useEffect(() => {
        const aoRolar = () => {
            const rolou = window.scrollY > 90;
            document.body.classList.toggle('is-scrolled', rolou);

            if (!rolou) {
                const estavaDigitandoNoFlutuante = document.activeElement === floatingInputRef.current;
                setBuscaFlutuanteAberta(false);

                if (estavaDigitandoNoFlutuante && globalInputRef.current) {
                    const inputTopo = globalInputRef.current;
                    inputTopo.focus();
                    const fim = inputTopo.value.length;
                    inputTopo.setSelectionRange(fim, fim);
                }
            }
        };

        window.addEventListener('scroll', aoRolar, { passive: true });
        aoRolar();
        return () => {
            window.removeEventListener('scroll', aoRolar);
            document.body.classList.remove('is-scrolled');
        };
    }, []);

    useEffect(() => {
        if (!buscaFlutuanteAberta) return;

        const inputFlutuante = floatingInputRef.current;
        if (inputFlutuante) {
            inputFlutuante.focus();
            const fim = inputFlutuante.value.length;
            inputFlutuante.setSelectionRange(fim, fim);
        }

        const aoClicarFora = (e: MouseEvent) => {
            if (floatingDockRef.current && !floatingDockRef.current.contains(e.target as Node)) {
                setBuscaFlutuanteAberta(false);
            }
        };

        const aoTeclar = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setBuscaFlutuanteAberta(false);
            }
        };

        document.addEventListener('mousedown', aoClicarFora);
        document.addEventListener('keydown', aoTeclar);
        return () => {
            document.removeEventListener('mousedown', aoClicarFora);
            document.removeEventListener('keydown', aoTeclar);
        };
    }, [buscaFlutuanteAberta]);

    return (
        <>
            <header className="stage-header">
                <div className="header-left-group">
                    <button type="button" className="mobile-menu-btn" aria-label="Abrir menu lateral" onClick={onAbrirMenuMobile}>
                        <Icon name="menu" size={20} />
                    </button>

                    <div className="search-pill-wrap">
                        <label htmlFor="globalSearchInput" className="sr-only">Buscar música, artista ou álbum</label>
                        <input
                            ref={globalInputRef}
                            id="globalSearchInput"
                            type="search"
                            className="search-pill-input"
                            placeholder="Buscar por música, artista ou álbum..."
                            autoComplete="off"
                            value={buscaGlobal}
                            onChange={(e) => onMudarBusca(e.target.value)}
                        />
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

            <div ref={floatingDockRef} className="floating-search-dock" aria-label="Busca rápida">
                <div className="floating-search-popover" hidden={!buscaFlutuanteAberta}>
                    <div className="floating-search-field">
                        <input
                            ref={floatingInputRef}
                            type="search"
                            className="search-pill-input"
                            placeholder="Buscar por música, artista ou álbum..."
                            autoComplete="off"
                            value={buscaGlobal}
                            onChange={(e) => onMudarBusca(e.target.value)}
                        />
                        {buscaGlobal ? (
                            <button
                                type="button"
                                className="search-pill-clear"
                                aria-label="Limpar busca"
                                onClick={() => {
                                    onMudarBusca('');
                                    floatingInputRef.current?.focus();
                                }}
                            >
                                <Icon name="close" size={14} />
                            </button>
                        ) : (
                            <span className="search-pill-icon" aria-hidden="true">
                                <Icon name="search" size={16} />
                            </span>
                        )}
                    </div>
                </div>

                <button
                    type="button"
                    className="floating-search-fab"
                    aria-expanded={buscaFlutuanteAberta}
                    aria-label={buscaFlutuanteAberta ? 'Fechar busca' : 'Abrir busca'}
                    title="Buscar no catálogo"
                    onClick={() => setBuscaFlutuanteAberta((v) => !v)}
                >
                    <Icon name="search" size={20} />
                    {buscaGlobal && <span className="floating-search-dot" aria-hidden="true" />}
                </button>
            </div>
        </>
    );
}
