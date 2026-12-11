import { useEffect, useState, type FormEvent } from "react";
import type { Genero, Musica } from "../types/musica";
import { spotifyService } from "../services/spotifyService";
import { musicaService } from "../services/musicaService";
import { formatarDuracaoMs } from "../utils/formatadores";
import type { SpotifyBuscaItem } from "../types/spotify";
import "../styles/importar.css";

interface ImportarPageProps{
    musicasExistentes: Musica[];
    generos: Genero[];
    onMusicaImportada: () => Promise<void>;
    onNotificar: (msg: string) => void;
}

export function ImportarPage({
    musicasExistentes,
    generos,
    onMusicaImportada,
    onNotificar,
}: ImportarPageProps){
    const [termo, setTermo] = useState('');
    const [resultados, setResultados] = useState<SpotifyBuscaItem[]>([]);
    const [buscando, setBuscando] = useState(false);

    const [selecionada, setSelecionada] = useState<SpotifyBuscaItem | null>(null);
    const [descricao, setDescricao] = useState('');
    const [idsGeneros, setIdsGeneros] = useState<number[]>([]);
    const [filtroGenero, setFiltroGenero] = useState('');
    const [importando, setImportando] = useState(false);

    const termoGenero = filtroGenero.trim().toLowerCase();
    const generosFiltrados = termoGenero
        ? generos.filter((g) => g.nome.toLowerCase().includes(termoGenero))
        : generos;

    useEffect(() => {
        if (generos.length === 0) {
            onMusicaImportada();
        }
    }, [generos.length, onMusicaImportada]);

    async function aoBuscar(e: FormEvent) {
        e.preventDefault();
        if(!termo.trim()) return;

        setBuscando(true);
        try{
            const lista = await spotifyService.buscar(termo.trim());
            setResultados(lista);
            setSelecionada(lista[0] ?? null);
        }catch{
            onNotificar('Erro ao buscar no Spotify. Verifique se você está logado como ADMIN.');
        }finally{
            setBuscando(false);
        }
    }

    function alternarGenero(id: number){
        setIdsGeneros((atual) => atual.includes(id) ? atual.filter((g) => g !== id) : [...atual, id]);
    }

    async function aoImportar(e: FormEvent) {
        e.preventDefault();
        if(!selecionada) return;
        if(idsGeneros.length === 0){
            onNotificar('Selecione pelo menos um gênero.');
            return;
        }

        setImportando(true);
        try{
            await musicaService.importarDoSpotify({
                spotifyTrackId: selecionada.spotifyTrackId,
                descricao: descricao.trim(),
                idGeneros: idsGeneros,
            });
            await onMusicaImportada();
            setDescricao('');
            setIdsGeneros([]);
            onNotificar(`"${selecionada.titulo}" importada para o catálogo!`);
        }catch(err: unknown){
            const axiosErr = err as {
                response?: {
                    status?: number;
                    data?: {
                        mensagem?: string;
                        title?: string;
                        errors?: Record<string, string[]>;
                    };
                };
            };
            const data = axiosErr?.response?.data;
            const primeiroErroValidacao = data?.errors
                ? Object.values(data.errors).flat().find(Boolean)
                : undefined;

            if (data?.mensagem) {
                onNotificar(data.mensagem);
            } else if (primeiroErroValidacao) {
                onNotificar(primeiroErroValidacao);
            } else if (axiosErr?.response?.status === 401 || axiosErr?.response?.status === 403) {
                onNotificar('Sessão expirada ou sem permissão de ADMIN. Faça login novamente.');
            } else if (axiosErr?.response?.status) {
                onNotificar(`Erro ${axiosErr.response.status} ao importar a música.${data?.title ? ` (${data.title})` : ''}`);
            } else {
                onNotificar('Não foi possível conectar à API para importar a música.');
            }
        }finally{
            setImportando(false);
        }
    }

    return(
        <div className="importar-page">
            <div>
                <h1 className="section-heading">Importar do Spotify</h1>
                <p className="importar-subtitulo">Pesquise uma faixa oficial, escolha os gêneros e adicione a curiosidade/história dela.</p>
            </div>

            <form action="" className="surface-card importar-busca-card" onSubmit={aoBuscar}>
                <input type="search" className="text-input importar-busca-input" placeholder="Digite o nome da música ou artista (ex: The Weekend Starboy)..." value={termo} onChange={(e) => setTermo(e.target.value)}/>
                <button type="submit" className="btn-primary" disabled={buscando}>
                    {buscando ? 'Buscando...' : 'Buscar no Spotify'}
                </button>
            </form>

            <div className="importar-grid">
                <div className="importar-resultados">
                    {resultados.length === 0 ? (
                        <div className="surface-card importar-vazio">
                            Faça uma busca acima para listar faixas do Spotify.
                        </div>
                    ): (
                        resultados.map((item) => {
                            const tituloNorm = item.titulo.trim().toLowerCase();
                            const artistaPrincipalNorm = (item.artistas.split(',')[0] ?? '').trim().toLowerCase();
                            const jaNoCatalogo = musicasExistentes.some(
                                (m) =>
                                    m.spotifyId === item.spotifyTrackId ||
                                    (m.titulo.trim().toLowerCase() === tituloNorm &&
                                        (m.artistas[0] ?? '').trim().toLowerCase() === artistaPrincipalNorm)
                            );
                            const ativa = selecionada?.spotifyTrackId === item.spotifyTrackId;

                            return(
                                <div key={item.spotifyTrackId} className={`surface-card importar-item ${ativa ? 'is-selecionada' : ''}`} onClick={() => setSelecionada(item)}>
                                        <img src={item.capaUrl || 'https://placehold.co/120x120/E8EFF7/1D4ED8?text=♪'} alt={item.titulo} className="importar-capa"/>
                                        <div className="od-field od-fill">
                                            <strong className="od-truncate">{item.titulo}</strong>
                                            <span className="od-truncate importar-subtitulo">{item.artistas} · {item.album}</span>
                                        </div>
                                        <span className="wave-time">{formatarDuracaoMs(item.duracaoMs)}</span>
                                        {jaNoCatalogo && <span className="genre-chip">Já cadastrada</span>}
                                </div>
                            );
                        })
                    )}
                </div>

                <form className="surface-card importar-form-card" onSubmit={aoImportar}>
                    <h2 className="section-heading">Detalhes da importação</h2>

                    {!selecionada ? (
                        <p className="importar-subtitulo">Selecione uma faixa ao lado para preencher a curiosidade e importar.</p>
                    ): (
                        <>
                            <div>
                                <strong>{selecionada.titulo}</strong>
                                <p className="importar-subtitulo">{selecionada.artistas} · {selecionada.album}</p>
                            </div>

                            <div className="od-field">
                                <div className="importar-generos-header">
                                    <span className="field-label">
                                        Gênero *{idsGeneros.length > 0 ? ` (${idsGeneros.length} selecionado${idsGeneros.length > 1 ? 's' : ''})` : ''}
                                    </span>
                                    {generos.length > 8 && (
                                        <input
                                            type="search"
                                            className="text-input importar-genero-filtro"
                                            placeholder="Filtrar gênero..."
                                            value={filtroGenero}
                                            onChange={(e) => setFiltroGenero(e.target.value)}
                                        />
                                    )}
                                </div>
                                {generos.length === 0 ? (
                                    <div className="importar-generos-lista">
                                        <span className="importar-subtitulo">Nenhum gênero carregado.</span>
                                        <button type="button" className="btn-secondary" style={{ minHeight: 32, padding: '4px 12px', fontSize: '0.8rem' }} onClick={() => onMusicaImportada()}>
                                            Recarregar gêneros
                                        </button>
                                    </div>
                                ) : generosFiltrados.length === 0 ? (
                                    <p className="importar-subtitulo">Nenhum gênero encontrado para "{filtroGenero}".</p>
                                ) : (
                                    <div className="importar-generos-lista">
                                        {generosFiltrados.map((g) => (
                                            <button key={g.id} type="button" className="genre-pill-btn" aria-pressed={idsGeneros.includes(g.id)} onClick={() => alternarGenero(g.id)}>{g.nome}</button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="od-field">
                                <div className="importar-generos-header">
                                    <label htmlFor="importDescricao" className="field-label">
                                        História &amp; Curiosidades *
                                    </label>
                                    <span className="mono-tag">
                                        {descricao.length}/1000
                                    </span>
                                </div>
                                <textarea
                                    id="importDescricao"
                                    className="textarea-input"
                                    maxLength={1000}
                                    placeholder="Conte a história de gravação, curiosidades e qual faixa do álbum ela é..."
                                    value={descricao}
                                    onChange={(e) => setDescricao(e.target.value)}
                                    required
                                />
                            </div>

                            <button type="submit" className="btn-primary" disabled={importando}>
                                {importando ? 'Importando...' : 'Salvar no catálogo'}
                            </button>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
}