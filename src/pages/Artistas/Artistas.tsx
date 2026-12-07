import type { Musica } from '../../types/musica';
import './Artistas.css';

interface ArtistasPageProps {
    musicas: Musica[];
    onSelecionarArtista: (nomeArtista: string) => void;
}

interface ResumoArtista {
    nome: string;
    capaUrl: string | null;
    generos: string[];
}

export function ArtistasPage({ musicas, onSelecionarArtista }: ArtistasPageProps) {
    const mapa = new Map<string, ResumoArtista>();

    for (const musica of musicas) {
        for (const nomeArtista of musica.artistas) {
            const atual = mapa.get(nomeArtista);
            const generosMusica = musica.generos.map((g) => g.nome);

            if (!atual) {
                mapa.set(nomeArtista, {
                    nome: nomeArtista,
                    capaUrl: musica.albumCapaUrl,
                    generos: [...generosMusica],
                });
            } else {
                if (!atual.capaUrl && musica.albumCapaUrl) atual.capaUrl = musica.albumCapaUrl;
                for (const g of generosMusica) {
                    if (!atual.generos.includes(g)) atual.generos.push(g);
                }
            }
        }
    }

    const artistas = Array.from(mapa.values()).sort((a, b) => a.nome.localeCompare(b.nome));

    return (
        <div className="artistas-page">
            <div>
                <h1 className="section-heading">Artistas do Acervo</h1>
                <p className="artistas-subtitulo">
                    Clique em um artista para ver todas as músicas e curiosidades cadastradas.
                </p>
            </div>

            {artistas.length === 0 ? (
                <div className="surface-card artistas-vazio">Nenhum artista cadastrado ainda.</div>
            ) : (
                <div className="artistas-grid">
                    {artistas.map((art) => (
                        <button
                            key={art.nome}
                            type="button"
                            className="surface-card artista-card"
                            onClick={() => onSelecionarArtista(art.nome)}
                        >
                            <img
                                src={art.capaUrl || 'https://placehold.co/300x300/E8EFF7/1D4ED8?text=♪'}
                                alt={art.nome}
                                className="artista-capa"
                            />
                            <strong className="od-truncate artista-nome">{art.nome}</strong>
                            <div className="od-cluster">
                                {art.generos.slice(0, 3).map((g) => (
                                    <span key={g} className="genre-chip">
                                        {g}
                                    </span>
                                ))}
                            </div>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}