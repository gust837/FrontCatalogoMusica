import { useAuth } from "../contexts/AuthContext";
import type { PaginaId } from "../types/navegacao";
import { Icon, type IconName } from "./Icons";

interface SidebarProps {
    paginaAtual: PaginaId;
    abertaMobile: boolean;
    onFecharMobile: () => void;
    onNavegar: (pagina: PaginaId) => void
    onSair: () => void;
}

interface NavItem {
    id: PaginaId;
    label: string;
    icon: IconName;
    somenteAdmin?: boolean;
    somenteLogado?: boolean;
}

const ITENS_MENU: NavItem[] = [
    { id: 'home', label: 'Inicio', icon: 'home' },
    { id: 'catalogo', label: 'Catalogo & Letras', icon: 'catalogo' },
    { id: 'artistas', label: 'Artistas', icon: 'artistas' },
    { id: 'perfil', label: 'Meu perfil', icon: 'perfil', somenteLogado: true },
    { id: 'importar', label: 'Importar', icon: 'importar', somenteAdmin: true },
    { id: 'gestao', label: 'Gestão', icon: 'gestao', somenteAdmin: true },
];

export function Sidebar({
    paginaAtual,
    abertaMobile,
    onFecharMobile,
    onNavegar,
    onSair,
}: SidebarProps) {
    const { usuario, ehAdmin } = useAuth();

    const itensVisiveis = ITENS_MENU.filter((item) => {
        if (item.somenteAdmin) return ehAdmin;
        if (item.somenteLogado) return Boolean(usuario);
        return true;
    });

    function IrPara(pagina: PaginaId) {
        onNavegar(pagina);
        onFecharMobile();
    }

    return (
        <>
            <div className="sidebar-scrim" hidden={!abertaMobile} onClick={onFecharMobile} />
            <aside className={`siderbar-column ${abertaMobile ? 'is-open' : ''}`} aria-label="Navegação principal">
                <div className="sidebar-panel">
                    <button type="button" className="brand-btn" onClick={() => IrPara('home')}>
                        <span className="brand-wave" aria-hidden="true">
                            <Icon name="wave" size={17} />
                        </span>
                        <span>
                            <span className="brand-name">Acervo</span>
                            <span className="brand-sub">Catálogo Musical</span>
                        </span>
                    </button>

                    <nav className="sidebar-nav" aria-label="Páginas">
                        {itensVisiveis.map((item) => (
                            <button key={item.id} type="button" className="side-link" aria-current={paginaAtual === item.id ? 'page' : undefined} onClick={() => IrPara(item.id)}>
                                <Icon name={item.icon} size={16} />
                                <span>{item.label}</span>
                            </button>
                        ))}
                    </nav>

                    <div className="siderbar-footer">
                        {usuario ? (
                            <button type="button" className="siderbar-logout-btn" onClick={() => {
                                onSair();
                                onFecharMobile();
                            }}
                            >
                                <Icon name="logout" size={16} />
                                <span>Sair da conta</span>
                            </button>
                        ) : (
                            <button type="button" className="siderbar-logout-btn" onClick={() => IrPara('login')}>
                                <Icon name="login" size={16}/>
                                <span>Entrar</span>
                            </button>
                        )}
                    </div>
                </div>
            </aside>
        </>
    )
}