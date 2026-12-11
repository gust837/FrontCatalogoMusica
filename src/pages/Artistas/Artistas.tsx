import { useMemo } from 'react';
import type { Musica } from '../../types/musica';
import '../../styles/artistas.css';

interface ArtistasPageProps {
  musicas: Musica[];
  onSelecionarArtista: (nomeArtista: string) => void;
}

interface ResumoArtista {
  nome: string;
  imagemUrl: string | null;
  capaFallback: string | null;
}

export function ArtistasPage({ musicas, onSelecionarArtista }: ArtistasPageProps) {
  const artistas = useMemo(() => {
    const mapa = new Map<string, ResumoArtista>();

    for (const musica of musicas) {
      if (musica.artistasDetalhes && musica.artistasDetalhes.length > 0) {
        for (const art of musica.artistasDetalhes) {
          const atual = mapa.get(art.nome);
          if (!atual) {
            mapa.set(art.nome, {
              nome: art.nome,
              imagemUrl: art.imagemUrl,
              capaFallback: musica.albumCapaUrl,
            });
          } else {
            if (!atual.imagemUrl && art.imagemUrl) atual.imagemUrl = art.imagemUrl;
            if (!atual.capaFallback && musica.albumCapaUrl) atual.capaFallback = musica.albumCapaUrl;
          }
        }
      } else {
        for (const nomeArtista of musica.artistas) {
          if (!mapa.has(nomeArtista)) {
            mapa.set(nomeArtista, {
              nome: nomeArtista,
              imagemUrl: null,
              capaFallback: musica.albumCapaUrl,
            });
          }
        }
      }
    }

    return Array.from(mapa.values()).sort((a, b) =>
      a.nome.localeCompare(b.nome, 'pt-BR')
    );
  }, [musicas]);

  return (
    <section className="section-block">
      <div>
        <h1 className="section-heading" style={{ fontSize: '1.35rem' }}>
          Artistas no Acervo
        </h1>
        <p className="section-subtitle">
          Selecione um artista para filtrar suas obras e fichas técnicas no catálogo.
        </p>
      </div>

      {artistas.length === 0 ? (
        <div className="empty-state">
          <p>Nenhum artista encontrado no catálogo ainda.</p>
        </div>
      ) : (
        <div className="artists-grid">
          {artistas.map((artista) => {
            const foto =
              artista.imagemUrl ||
              artista.capaFallback ||
              'https://placehold.co/300x300/E8EFF7/1D4ED8?text=♪';

            return (
              <button
                key={artista.nome}
                type="button"
                className="artist-card"
                onClick={() => onSelecionarArtista(artista.nome)}
              >
                <span className="artist-thumb-wrap">
                  <img
                    className="od-media"
                    src={foto}
                    alt={artista.nome}
                    loading="lazy"
                  />
                </span>
                <span className="artist-card-info">
                  <strong className="artist-card-name od-truncate">{artista.nome}</strong>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
