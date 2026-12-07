import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { usePlayer } from "../contexts/PlayerContext";
import { favoritoService } from "../services/favoritoService";
import { usuarioService } from "../services/usuarioService";
import { resolverFotoUrl } from "../services/api";
import type { Musica } from "../types/musica";
import type { AvatarCategoria } from "../types/usuario";
import { obterIniciais } from "../utils/formatadores";
import { Icon } from "../components/Icons";
import "../styles/perfil.css";

interface PerfilPageProps{
    onAbrirMusica: (musicaId: number) => void;
    onNotificar: (msg: string) => void;
}

type AbaPerfil = 'favoritas' | 'avatares' | 'dados';

export function PerfilPage({onAbrirMusica, onNotificar}: PerfilPageProps){
    const {usuario, alternarFavorito, atualizarFotoLocal, recarregarPerfil} = useAuth();
    const {musicaAtual, tocando, selecionarMusica} = usePlayer();
    
    const [aba, setAba] = useState<AbaPerfil>('favoritas');
    const [favoritas, setFavoritas] = useState<Musica[]>([])
    const [categoriaAvatares, setCategoriaAvatares] = useState<AvatarCategoria[]>([]);
    const [enviandoFoto, setEnviandoFoto] = useState(false);

    const [nome, setNome] = useState(usuario?.nome ?? '');
    const [email, setEmail] = useState(usuario?.email ?? '');
    const [novaSenha, setNovaSenha] = useState('');
    const [salvandoDados, setSalvandoDados] = useState(false);

    useEffect(() => {
        if (!usuario) return;

        favoritoService.listar().then(setFavoritas).catch(() => {});
        usuarioService.listarAvatares().then(setCategoriaAvatares).catch(() => {});
    }, [usuario]);

    if(!usuario){
        return (
            <div className="surface-card perfil-vazio">Faça login para acessar seu perfil, favoritos e avatares.</div>
        );
    }

    const fotoPerfilUrl = resolverFotoUrl(usuario.fotoUrl);

    async function removerDosFavoritos(musica: Musica) {
        await alternarFavorito(musica.id);
        setFavoritas((lista) => lista.filter((m) => m.id !== musica.id));
        onNotificar(`"${musica.titulo}" removida das favoritas.`)
    }

    async function escolherAvatar(urlAvatar: string) {
        setEnviandoFoto(true);
        try{
            const novaUrl = await usuarioService.selecionarAvatar(urlAvatar);
            atualizarFotoLocal(novaUrl);
            onNotificar('Avatar de perfil atualizado!');
        } catch{
            onNotificar('Não foi possível aplicar este avatar.')
        }finally{
            setEnviandoFoto(false);
        }
    }

    async function aoEnviarArquivoFoto(e: ChangeEvent<HTMLInputElement>) {
        const arquivo = e.target.files?.[0];
        if(!arquivo) return;

        setEnviandoFoto(true);
        try{
            const  novaUrl = await usuarioService.uploadFotoPerfil(arquivo);
            atualizarFotoLocal(novaUrl);
            onNotificar('Foto de perfil enviada com sucesso!');
        }catch{
            onNotificar('Erro ao enviar imagem. Use JPG, PNG ou WEBP (máx. 5MB).')
        }finally{
            setEnviandoFoto(false);
            e.target.value = '';
        }
    }

        async function removerFoto() {
            setEnviandoFoto(true);
            try{
                await usuarioService.removerFotoPerfil();
                atualizarFotoLocal(null);
                onNotificar('Foto de perfil removida.');
            }finally{
                setEnviandoFoto(false);
            }
        }

        async function salvarDados(e: FormEvent) {
            e.preventDefault();
            setSalvandoDados(true);
            try{
                await usuarioService.atualizarMeuPerfil({
                    nome: nome.trim(),
                    email: email.trim(),
                    senha: novaSenha.trim() || undefined,
                });
                await recarregarPerfil();
                setNovaSenha('');
                onNotificar('Dados do perfil atualizados!');
            }catch{
                onNotificar('Não foi possível salvar. Verifique o e-mail ou a senha (mín. 8 caracteres).');
            }finally{
                setSalvandoDados(false);
            }
        }

        return (
            <div className="perfil-page">
                <section className="surface-card perfil-hero">
                    <div className="perfil-identidade">
                        <span className="perfil-avatar-grande">
                            {fotoPerfilUrl ? (
                                <img src={fotoPerfilUrl} alt={usuario.nome} className="perfil-avatar-img" />
                            ): (
                                obterIniciais(usuario.nome)
                            )}
                        </span>
                        <div>
                            <h1 className="perfil-nome">{usuario.nome}</h1>
                            <p className="perfil-email">{usuario.email} · <strong>{usuario.perfil}</strong></p>
                        </div>
                    </div>

                    <div className="perfil-abas" role="tablist">
                        <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'favoritas'} onClick={() => setAba('favoritas')}>
                            Favoritas ({favoritas.length})
                        </button>
                        <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'avatares'} onClick={() => setAba('avatares')}>
                            Foto &amp; Avatares
                        </button>
                        <button type="button" className="admin-tab-btn" role="tab" aria-selected={aba === 'dados'} onClick={() => setAba('dados')}>
                            Meus dados
                        </button>
                    </div>
                </section>

                {aba === 'favoritas' && (
                    <section className="perfil-favoritas-lista">
                        {favoritas.length === 0 ? (
                            <div className="surface-card perfil-vazio">Você ainda não favoritou nenhuma música. Clique no coração em qualquer faixa do catálogo</div>
                        ): (
                            favoritas.map((m) => {
                                const tocandoEsta = musicaAtual?.id === m.id && tocando;
                                return(
                                    <div key={m.id} className="surface-card perfil-favorita-item">
                                        <div className="perfil-favorita-info" onClick={() => onAbrirMusica(m.id)}>
                                            <img src={m.albumCapaUrl || 'https://placehold.co/120x120/E8EFF7/1D4ED8?text=♪'} alt={m.titulo} className="row-thumb od-media-cover" />
                                            <div className="od-field od-fill">
                                                <strong className="od-truncate">{m.titulo}</strong>
                                                <span className="od-truncate perfil-email">{m.artistas.join(', ')}</span>
                                            </div>
                                        </div>

                                        <div className="perfil-favorita-acoes">
                                            <button type="button" className="mini-arrow-btn" aria-label={tocandoEsta ? 'Pausar' : 'Ouvir'} onClick={() => selecionarMusica(m, true)}>
                                                <Icon name={tocandoEsta ? 'pause' : 'play'} size={14}/>
                                            </button>
                                            <button type="button" className="mini-arrow-btn" aria-label="Remover dos favoritos" aria-pressed={true} onClick={() => removerDosFavoritos(m)}>
                                                <Icon name="heart-fill" size={14}/>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </section>
                )}

                {aba === 'avatares' && (
                    <section className="surface-card perfil-avatares-bloco">
                        <div className="perfil-upload-barra">
                            <div>
                                <h2 className="section-heading">Escolha um avatar ou envie sua foto</h2>
                                <p className="perfil-email">Selecione um artista da galeria abaixo ou envie uma imagem do seu computador.</p>
                            </div>

                            <div className="perfil-upload-acoes">
                                <label className="btn-primary perfil-upload-label">
                                    <Icon name="upload" size={15}/>
                                    <span>{enviandoFoto ? 'Enviando...' : 'Enviar minha foto'}</span>
                                    <input type="file" accept=".jpg, .jpeg, .png, .webp" hidden disabled={enviandoFoto} onChange={aoEnviarArquivoFoto}/>
                                </label>

                                {usuario.fotoUrl && (
                                    <button type="button" className="btn-secondary" disabled={enviandoFoto} onClick={removerFoto}>Remover foto</button>
                                )}
                            </div>
                        </div>

                        {categoriaAvatares.length === 0 ? (
                            <p className="perfil-email">Nenhum avatar disponível na galeria local.</p>
                        ): (
                            categoriaAvatares.map((grupo) => (
                                <div key={grupo.categoria} className="perfil-categoria-bloco">
                                    <h3 className="perfil-categoria-titulo">{grupo.categoria}</h3>
                                    <div className="perfil-avatares-grid">
                                        {grupo.avatares.map((av) => {
                                            const ativo = usuario.fotoUrl === av.url;
                                            const src = resolverFotoUrl(av.url) ?? av.url;

                                            return(
                                                <button key={av.url} type="button" className={`perfil-avatar-opcao ${ativo ? 'is-ativo' : ''}`} disabled={enviandoFoto} onClick={() => escolherAvatar(av.url)}>
                                                    <img src={src} alt={av.nome} className="perfil-avatar-thumb" />
                                                    <span className="perfil-avatar-nome">{av.nome}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                )}

                {aba === 'dados' && (
                    <form className="surface-card perfil-form-card" onSubmit={salvarDados}>
                        <h2 className="section-heading">Editar informações da conta</h2>

                        <div className="od-field">
                            <label htmlFor="perfilNome" className="field-label">Nome</label>
                            <input id="perfilNome" type="text" className="text-input" value={nome} onChange={(e) => setNome(e.target.value)} required/>
                        </div>

                        <div className="od-field">
                            <label htmlFor="perfilEmail" className="field-label">Email</label>
                            <input id="perfilEmail" type="email" className="text-input" value={email} onChange={(e) => setEmail(e.target.value)} required/>
                        </div>

                        <div className="od-field">
                            <label htmlFor="perfilSenha" className="field-label">
                                Nova senha (opcional - mínimo 8 caracteres)
                            </label>
                            <input id="perfilSenha" type="password" className="text-input" placeholder="Deixe em branco para manter a senha atual" value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)}/>
                        </div>

                        <button type="submit" className="btn-primary" disabled={salvandoDados}>
                            {salvandoDados ? 'Salvando...' : 'Salvar alterações'}
                        </button>
                    </form>
                )}
            </div>
        );
}