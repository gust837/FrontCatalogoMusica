import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useState } from "react";
import type { PaginaId } from "../types/navegacao";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { PlayerBar } from "./PlayerBar";
import { Toast } from "./Toast";

import "./PaginaBase.css";

export interface OutletContexto {
    notificar: (texto: string) => void;
    buscaGlobal: string;
}

const ROTAS: Record<PaginaId, string> = {
    home: "/",
    catalogo: "/catalogo",
    artistas: "/artistas",
    perfil: "/perfil",
    importar: "/importar",
    gestao: "/gestao",
    login: "/login"
};

export function PaginaBase() {
    const navigate = useNavigate();
    const location = useLocation();
    const {logout} = useAuth();

    const [buscaGlobal, setBuscaGlobal] = useState("");
    const [somenteFavoritas, setSomenteFavoritas] = useState(false);
    const [menuMobileAberto, setMenuMobileAberto] = useState(false);
    const [toasts, setToasts] = useState<{ id: number; texto: string }[]>([]);

    const paginaAtual: PaginaId = (Object.keys(ROTAS) as PaginaId[]).find(
        (id) => ROTAS[id] === location.pathname
    ) ?? "home";

    function navegar(pagina: PaginaId) {
        navigate(ROTAS[pagina]);
    }

    function notificar(texto: string) {
        const id = Date.now();
        setToasts((atual) => [...atual, { id, texto }]);
        setTimeout(() => {
            setToasts((atual) => atual.filter((t) => t.id !== id));
        }, 3200);
    }

    function abrirMusica(musicaId: number) {
        navigate(`/catalogo/${musicaId}`);
    }

    function mudarBusca(valor: string) {
        setBuscaGlobal(valor);
        if (valor.trim() && location.pathname !== "/catalogo") {
            navigate("/catalogo");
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
                    notificar("Você saiu da conta.");
                    navegar("login");
                }}
            />

            <div className="main-stage">
                <Header
                    buscaGlobal={buscaGlobal}
                    somenteFavoritasAtivo={somenteFavoritas}
                    onMudarBusca={mudarBusca}
                    onAbrirMenuMobile={() => setMenuMobileAberto(true)}
                    onNavegar={navegar}
                    onAlternarFavoritas={() => {
                        setSomenteFavoritas((v) => !v);
                        navegar("catalogo");
                    }}
                />

                <main className="od-stack">
                    <Outlet context={{ notificar, buscaGlobal } satisfies OutletContexto} />
                </main>
            </div>

            <PlayerBar
                onAbrirLetra={abrirMusica}
                onNotificar={notificar}
                onPedirLogin={() => navegar("login")}
            />

            <Toast mensagens={toasts} />
        </div>
    );
}