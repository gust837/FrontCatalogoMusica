import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { usePlayer } from "../contexts/PlayerContext";
import type { Genero, Musica } from "../types/musica";
import { usuarioService } from "../services/usuarioService";
import { musicaService } from "../services/musicaService";
import { generoService } from "../services/generoService";
import type { Usuario } from "../types/usuario";
import { formatarDuracaoMs } from "../utils/formatadores";
import { Icon } from "../components/Icons";
import "../styles/gestao.css";

interface GestaoPageProps {
    musicas: Musica[];
    generos: Genero[];
    onRecarregarTudo: () => Promise<void>;
    onNotificar: (msg: string) => void;
}

type AbaGestao = 'musicas' | 'generos' | 'usuarios';

const ITENS_POR_PAGINA = 20;

export function GestaoPage({
    musicas,
    generos,
    onRecarregarTudo,
    onNotificar,
}: GestaoPageProps) {
    const { usuario: usuarioLogado } = useAuth();
    const { limparSeEstiverTocando } = usePlayer();
    const [aba, setAba] = useState<AbaGestao>('musicas');
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [novoGenero, setNovoGenero] = useState('');
    const [novoUsuarioNome, setNovoUsuarioNome] = useState('');
    const [novoUsuarioEmail, setNovoUsuarioEmail] = useState('');
    const [novoUsuarioSenha, setNovoUsuarioSenha] = useState('');
    const [cadastrandoUsuario, setCadastrandoUsuario] = useState(false);

    // Paginação real no servidor + busca + seleção em lote na aba Músicas
    const [buscaMusica, setBuscaMusica] = useState('');
    const [buscaDebounced, setBuscaDebounced] = useState('');
    const [paginaMusicas, setPaginaMusicas] = useState(1);
    const [itensMusicas, setItensMusicas] = useState<Musica[]>(musicas);
    const [totalMusicas, setTotalMusicas] = useState<number>(musicas.length);
    const [carregandoMusicas, setCarregandoMusicas] = useState(false);
    const [selecionadasIds, setSelecionadasIds] = useState<number[]>([]);
    const [excluindoLote, setExcluindoLote] = useState(false);
    const [confirmacaoExclusao, setConfirmacaoExclusao] = useState<
        | { tipo: 'unica'; musica: Musica }
        | { tipo: 'lote'; ids: number[]; nomesPreview: string[] }
        | null
    >(null);

    useEffect(() => {
        if (!confirmacaoExclusao || excluindoLote) return;
        const aoPressionarTecla = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setConfirmacaoExclusao(null);
        };
        window.addEventListener('keydown', aoPressionarTecla);
        return () => window.removeEventListener('keydown', aoPressionarTecla);
    }, [confirmacaoExclusao, excluindoLote]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setBuscaDebounced(buscaMusica);
            setPaginaMusicas(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [buscaMusica]);

    const carregarPaginaMusicas = useCallback(async (pagina: number, busca: string) => {
        setCarregandoMusicas(true);
        try {
            const res = await musicaService.listar({
                pagina,
                tamanhoPagina: ITENS_POR_PAGINA,
                busca: busca.trim() || undefined,
                ordenacao: 'recente',
            });
            setItensMusicas(res.itens);
            setTotalMusicas(res.total);
        } catch {
            onNotificar('Não foi possível carregar a lista de músicas.');
        } finally {
            setCarregandoMusicas(false);
        }
    }, [onNotificar]);

    useEffect(() => {
        if (aba !== 'musicas') return;
        let cancelado = false;

        musicaService
            .listar({
                pagina: paginaMusicas,
                tamanhoPagina: ITENS_POR_PAGINA,
                busca: buscaDebounced.trim() || undefined,
                ordenacao: 'recente',
            })
            .then((res) => {
                if (!cancelado) {
                    setItensMusicas(res.itens);
                    setTotalMusicas(res.total);
                    setCarregandoMusicas(false);
                }
            })
            .catch(() => {
                if (!cancelado) setCarregandoMusicas(false);
            });

        return () => {
            cancelado = true;
        };
    }, [aba, paginaMusicas, buscaDebounced]);

    useEffect(() => {
        if (aba === 'usuarios') {
            usuarioService.listarTodos().then(setUsuarios).catch(() => { });
        }
    }, [aba]);

    const totalPaginas = Math.max(1, Math.ceil(totalMusicas / ITENS_POR_PAGINA));
    const paginaSegura = Math.min(paginaMusicas, totalPaginas);
    const todasDaPaginaSelecionadas =
        itensMusicas.length > 0 && itensMusicas.every((m) => selecionadasIds.includes(m.id));

    function alternarSelecao(id: number) {
        setSelecionadasIds((atual) =>
            atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
        );
    }

    function alternarSelecionarTodasDaPagina() {
        const idsPagina = itensMusicas.map((m) => m.id);
        if (todasDaPaginaSelecionadas) {
            setSelecionadasIds((atual) => atual.filter((id) => !idsPagina.includes(id)));
        } else {
            setSelecionadasIds((atual) => Array.from(new Set([...atual, ...idsPagina])));
        }
    }

    function solicitarExclusaoMusica(musica: Musica) {
        setConfirmacaoExclusao({ tipo: 'unica', musica });
    }

    function solicitarExclusaoSelecionadas() {
        if (selecionadasIds.length === 0) return;
        const nomesPreview = itensMusicas
            .filter((m) => selecionadasIds.includes(m.id))
            .map((m) => m.titulo)
            .slice(0, 4);
        setConfirmacaoExclusao({
            tipo: 'lote',
            ids: [...selecionadasIds],
            nomesPreview,
        });
    }

    async function confirmarExclusao() {
        if (!confirmacaoExclusao) return;

        setExcluindoLote(true);
        try {
            if (confirmacaoExclusao.tipo === 'unica') {
                const { musica } = confirmacaoExclusao;
                await musicaService.excluir(musica.id);
                limparSeEstiverTocando([musica.id]);
                setSelecionadasIds((atual) => atual.filter((id) => id !== musica.id));
                const novaPagina =
                    itensMusicas.length <= 1 && paginaSegura > 1 ? paginaSegura - 1 : paginaSegura;
                setPaginaMusicas(novaPagina);
                await Promise.all([
                    onRecarregarTudo(),
                    carregarPaginaMusicas(novaPagina, buscaDebounced),
                ]);
                onNotificar(`"${musica.titulo}" removida do catálogo.`);
            } else {
                const removidas = await musicaService.excluirEmLote(confirmacaoExclusao.ids);
                limparSeEstiverTocando(confirmacaoExclusao.ids);
                setSelecionadasIds([]);
                const novaPagina =
                    itensMusicas.length <= removidas && paginaSegura > 1 ? paginaSegura - 1 : paginaSegura;
                setPaginaMusicas(novaPagina);
                await Promise.all([
                    onRecarregarTudo(),
                    carregarPaginaMusicas(novaPagina, buscaDebounced),
                ]);
                onNotificar(
                    `${removidas} ${removidas === 1 ? 'música removida' : 'músicas removidas'} do catálogo.`
                );
            }
            setConfirmacaoExclusao(null);
        } catch {
            onNotificar('Erro ao remover a(s) música(s).');
        } finally {
            setExcluindoLote(false);
        }
    }

    async function cadastrarGenero(e: FormEvent) {
        e.preventDefault();
        if (!novoGenero.trim()) return;

        try {
            await generoService.cadastrar(novoGenero.trim());
            setNovoGenero('');
            await onRecarregarTudo();
            onNotificar('Gênero cadastrado com sucesso!');
        } catch {
            onNotificar('Não foi possível cadastrar (talvez já tenha um genero com esse nome).');
        }
    }

    async function cadastrarUsuario(e: FormEvent) {
        e.preventDefault();
        const nomeLimpo = novoUsuarioNome.trim();
        const emailLimpo = novoUsuarioEmail.trim();
        const senhaLimpa = novoUsuarioSenha.trim();

        if (!nomeLimpo || !emailLimpo) return;
        if (senhaLimpa.length < 8) {
            onNotificar('A senha inicial deve ter no mínimo 8 caracteres.');
            return;
        }

        setCadastrandoUsuario(true);
        try {
            await usuarioService.cadastrarPorAdmin({
                nome: nomeLimpo,
                email: emailLimpo,
                senha: senhaLimpa,
            });
            setNovoUsuarioNome('');
            setNovoUsuarioEmail('');
            setNovoUsuarioSenha('');
            const atualizados = await usuarioService.listarTodos();
            setUsuarios(atualizados);
            onNotificar(`Usuário "${nomeLimpo}" cadastrado com perfil USER!`);
        } catch (err: unknown) {
            const msgApi = (err as { response?: { data?: { mensagem?: string } } })?.response?.data?.mensagem;
            onNotificar(msgApi || 'Não foi possível cadastrar o usuário.');
        } finally {
            setCadastrandoUsuario(false);
        }
    }

    async function alternarAtivoUsuario(u: Usuario) {
        try {
            await usuarioService.atualizarPorAdmin(u.id, {
                nome: u.nome,
                email: u.email,
                perfil: u.perfil,
                ativo: !u.ativo,
            });
            const atualizados = await usuarioService.listarTodos();
            setUsuarios(atualizados);
            onNotificar(`Usuário "${u.nome}" ${!u.ativo ? 'ativado' : 'desativado'}.`);
        } catch {
            onNotificar('Erro ao atualizar usuário.');
        }
    }

    return (
        <div className="gestao-page">
            <div className="gestao-topo">
                <div>
                    <h1 className="section-heading">Gestão do Acervo</h1>
                    <p className="gestao-subtitulo">Administre músicas, gêneros e usuários cadastrados.</p>
                </div>

                <div className="gestao-abas" role="tablist">
                    <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'musicas'} onClick={() => setAba('musicas')}>
                        Músicas ({totalMusicas})
                    </button>
                    <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'generos'} onClick={() => setAba('generos')}>
                        Gêneros ({generos.length})
                    </button>
                    <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'usuarios'} onClick={() => setAba('usuarios')}>
                        Usuários
                    </button>
                </div>
            </div>

            {aba === 'musicas' && (
                <section className="surface-card gestao-card">
                    <div className="gestao-toolbar">
                        <input
                            type="search"
                            className="text-input gestao-input-flex"
                            placeholder="Buscar música, artista, álbum ou gênero..."
                            value={buscaMusica}
                            onChange={(e) => setBuscaMusica(e.target.value)}
                        />

                        {selecionadasIds.length > 0 && (
                            <div className="gestao-lote-bar">
                                <span className="mono-tag">
                                    {selecionadasIds.length}{' '}
                                    {selecionadasIds.length === 1 ? 'selecionada' : 'selecionadas'}
                                </span>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={excluindoLote}
                                    onClick={() => setSelecionadasIds([])}
                                >
                                    Limpar
                                </button>
                                <button
                                    type="button"
                                    className="btn-danger"
                                    disabled={excluindoLote}
                                    onClick={solicitarExclusaoSelecionadas}
                                >
                                    <Icon name="trash" size={14} />
                                    <span>{excluindoLote ? 'Excluindo...' : `Excluir (${selecionadasIds.length})`}</span>
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="gestao-tabela-wrap">
                        <table className="gestao-tabela">
                            <thead>
                                <tr>
                                    <th className="gestao-check-col">
                                        <input
                                            type="checkbox"
                                            aria-label="Selecionar todas as músicas desta página"
                                            checked={todasDaPaginaSelecionadas}
                                            onChange={alternarSelecionarTodasDaPagina}
                                        />
                                    </th>
                                    <th>Título</th>
                                    <th>Artistas</th>
                                    <th>Álbum</th>
                                    <th>Duração</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {carregandoMusicas && itensMusicas.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="gestao-subtitulo">
                                            Carregando músicas...
                                        </td>
                                    </tr>
                                ) : itensMusicas.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="gestao-subtitulo">
                                            Nenhuma música encontrada.
                                        </td>
                                    </tr>
                                ) : (
                                    itensMusicas.map((m) => {
                                        const selecionada = selecionadasIds.includes(m.id);
                                        return (
                                            <tr key={m.id} className={selecionada ? 'is-selecionada' : undefined}>
                                                <td className="gestao-check-col">
                                                    <input
                                                        type="checkbox"
                                                        aria-label={`Selecionar ${m.titulo}`}
                                                        checked={selecionada}
                                                        onChange={() => alternarSelecao(m.id)}
                                                    />
                                                </td>
                                                <td><strong>{m.titulo}</strong></td>
                                                <td>{m.artistas.join(', ')}</td>
                                                <td>{m.albumTitulo ?? '-'}</td>
                                                <td>{formatarDuracaoMs(m.duracaoMs)}</td>
                                                <td className="gestao-acoes-cell">
                                                    <button type="button" className="mini-arrow-btn" aria-label={`Remover ${m.titulo}`} onClick={() => solicitarExclusaoMusica(m)}>
                                                        <Icon name="trash" size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {totalPaginas > 1 && (
                        <div className="gestao-paginacao">
                            <span className="gestao-subtitulo">
                                Página {paginaSegura} de {totalPaginas} · {totalMusicas} obras no total
                            </span>
                            <div className="gestao-paginacao-btns">
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={paginaSegura <= 1 || carregandoMusicas}
                                    onClick={() => setPaginaMusicas(Math.max(1, paginaSegura - 1))}
                                >
                                    Anterior
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={paginaSegura >= totalPaginas || carregandoMusicas}
                                    onClick={() => setPaginaMusicas(Math.min(totalPaginas, paginaSegura + 1))}
                                >
                                    Próxima
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            )}

            {aba === 'generos' && (
                <section className="surface-card gestao-card">
                    <form className="gestao-form-inline" onSubmit={cadastrarGenero}>
                        <input type="text" className="text-input gestao-input-flex" placeholder="Nome do novo gênero (ex.: Jazz, Indie)..." value={novoGenero} onChange={(e) => setNovoGenero(e.target.value)} required />
                        <button type="submit" className="btn-primary">
                            <Icon name="plus" size={15} />
                            <span>Adicionar gênero</span>
                        </button>
                    </form>

                    <div className="gestao-tabela-wrap">
                        <table className="gestao-tabela">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nome</th>
                                    <th>Músicas vinculadas</th>
                                </tr>
                            </thead>
                            <tbody>
                                {generos.map((g) => (
                                    <tr key={g.id}>
                                        <td>#{g.id}</td>
                                        <td><strong>{g.nome}</strong></td>
                                        <td>{musicas.filter((m) => m.generos.some((x) => x.id === g.id)).length}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {aba === 'usuarios' && (
                <section className="surface-card gestao-card">
                    <form className="gestao-form-usuario" onSubmit={cadastrarUsuario}>
                        <div className="gestao-form-usuario-grid">
                            <input
                                type="text"
                                className="text-input"
                                placeholder="Nome completo *"
                                value={novoUsuarioNome}
                                onChange={(e) => setNovoUsuarioNome(e.target.value)}
                                required
                            />
                            <input
                                type="email"
                                className="text-input"
                                placeholder="E-mail *"
                                value={novoUsuarioEmail}
                                onChange={(e) => setNovoUsuarioEmail(e.target.value)}
                                required
                            />
                            <input
                                type="password"
                                className="text-input"
                                placeholder="Senha inicial (mín. 8 caracteres) *"
                                minLength={8}
                                value={novoUsuarioSenha}
                                onChange={(e) => setNovoUsuarioSenha(e.target.value)}
                                required
                            />
                            <button type="submit" className="btn-primary" disabled={cadastrandoUsuario}>
                                <Icon name="plus" size={15} />
                                <span>{cadastrandoUsuario ? 'Cadastrando...' : 'Cadastrar usuário'}</span>
                            </button>
                        </div>
                        <p className="gestao-subtitulo">
                            Novas contas são criadas exclusivamente com perfil <strong>USER</strong> e não podem ser promovidas para ADMIN.
                        </p>
                    </form>

                    <div className="gestao-tabela-wrap">
                        <table className="gestao-tabela">
                            <thead>
                                <tr>
                                    <th>Nome</th>
                                    <th>Email</th>
                                    <th>Perfil</th>
                                    <th>Status</th>
                                    <th>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {usuarios.map((u) => (
                                    <tr key={u.id}>
                                        <td><strong>{u.nome}</strong></td>
                                        <td>{u.email}</td>
                                        <td>{u.perfil}</td>
                                        <td>{u.ativo ? 'Ativo' : 'Inativo'}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className="btn-secondary"
                                                disabled={u.id === usuarioLogado?.id}
                                                title={u.id === usuarioLogado?.id ? 'Você não pode desativar sua própria conta' : undefined}
                                                onClick={() => alternarAtivoUsuario(u)}
                                            >
                                                {u.ativo ? 'Desativar' : 'Ativar'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {confirmacaoExclusao && (
                <div
                    className="gestao-modal-backdrop"
                    role="presentation"
                    onClick={() => {
                        if (!excluindoLote) setConfirmacaoExclusao(null);
                    }}
                >
                    <div
                        className="gestao-modal-card"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="modalExclusaoTitulo"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="gestao-modal-head">
                            <span className="gestao-modal-icon" aria-hidden="true">
                                <Icon name="trash" size={18} />
                            </span>
                            <div className="gestao-modal-copy">
                                <h2 id="modalExclusaoTitulo" className="gestao-modal-titulo">
                                    {confirmacaoExclusao.tipo === 'unica'
                                        ? 'Remover música do catálogo?'
                                        : `Remover ${confirmacaoExclusao.ids.length} ${
                                              confirmacaoExclusao.ids.length === 1 ? 'música' : 'músicas'
                                          }?`}
                                </h2>
                                <p className="gestao-modal-desc">
                                    {confirmacaoExclusao.tipo === 'unica' ? (
                                        <>
                                            Tem certeza que deseja remover{' '}
                                            <strong>{confirmacaoExclusao.musica.titulo}</strong> do acervo? Você
                                            poderá reimportá-la do Spotify novamente se precisar.
                                        </>
                                    ) : (
                                        <>
                                            As músicas selecionadas serão removidas do catálogo público. Você
                                            poderá reimportá-las depois se precisar.
                                        </>
                                    )}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="mini-arrow-btn gestao-modal-close"
                                aria-label="Fechar modal"
                                disabled={excluindoLote}
                                onClick={() => setConfirmacaoExclusao(null)}
                            >
                                <Icon name="close" size={15} />
                            </button>
                        </div>

                        {confirmacaoExclusao.tipo === 'lote' && confirmacaoExclusao.nomesPreview.length > 0 && (
                            <ul className="gestao-modal-lista">
                                {confirmacaoExclusao.nomesPreview.map((nome, idx) => (
                                    <li key={`${nome}-${idx}`} className="od-truncate">
                                        {nome}
                                    </li>
                                ))}
                                {confirmacaoExclusao.ids.length > confirmacaoExclusao.nomesPreview.length && (
                                    <li className="gestao-modal-mais">
                                        + {confirmacaoExclusao.ids.length - confirmacaoExclusao.nomesPreview.length}{' '}
                                        outra(s) obra(s)
                                    </li>
                                )}
                            </ul>
                        )}

                        <div className="gestao-modal-acoes">
                            <button
                                type="button"
                                className="btn-secondary"
                                disabled={excluindoLote}
                                onClick={() => setConfirmacaoExclusao(null)}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                className="btn-danger"
                                disabled={excluindoLote}
                                onClick={confirmarExclusao}
                            >
                                <Icon name="trash" size={14} />
                                <span>{excluindoLote ? 'Excluindo...' : 'Confirmar exclusão'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
