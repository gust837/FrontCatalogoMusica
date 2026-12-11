import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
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

export function GestaoPage({
    musicas,
    generos,
    onRecarregarTudo,
    onNotificar,
}: GestaoPageProps) {
    const { usuario: usuarioLogado } = useAuth();
    const [aba, setAba] = useState<AbaGestao>('musicas');
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [novoGenero, setNovoGenero] = useState('');

    useEffect(() => {
        if (aba === 'usuarios') {
            usuarioService.listarTodos().then(setUsuarios).catch(() => { });
        }
    }, [aba]);

    async function excluirMusica(musica: Musica) {
        const confirmou = window.confirm(`Deseja remover "${musica.titulo}" do catálogo?`);
        if (!confirmou) return;

        try {
            await musicaService.excluir(musica.id);
            await onRecarregarTudo();
            onNotificar(`"${musica.titulo}" removida do catálogo.`);
        } catch {
            onNotificar('Erro ao remover a música.');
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
                            Músicas ({musicas.length})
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
                        <div className="gestao-tabela-wrap">
                            <table className="gestao-tabela">
                                <thead>
                                    <tr>
                                        <th>Título</th>
                                        <th>Artistas</th>
                                        <th>Álbum</th>
                                        <th>Duração</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {musicas.map((m) => (
                                        <tr key={m.id}>
                                            <td><strong>{m.titulo}</strong></td>
                                            <td>{m.artistas.join(', ')}</td>
                                            <td>{m.albumTitulo ?? '-'}</td>
                                            <td>{formatarDuracaoMs(m.duracaoMs)}</td>
                                            <td className="gestao-acoes-cell">
                                                <button type="button" className="mini-arrow-btn" aria-label={`Remover ${m.titulo}`} onClick={() => excluirMusica(m)}>
                                                    <Icon name="trash" size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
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
            </div>
        );
}