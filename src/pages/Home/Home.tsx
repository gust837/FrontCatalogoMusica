import { useState, type CSSProperties } from 'react';
import { Icon } from '../../components/Icons';
import { useAuth } from '../../contexts/AuthContext';
import { usePlayer } from '../../contexts/PlayerContext';
import type { Genero, Musica } from '../../types/musica';
import { formatarDataAlbum } from '../../utils/formatadores';
import './Home.css';

interface HomePageProps {
    musicas: Musica[];
    generos: Genero[];
    onAbrirMusica: (musicaId: number) => void;
    onNotificar: (msg: string) => void;
    onPedirLogin: () => void;
}

export function HomePage({
    musicas,
    generos,
    onAbrirMusica,
    onNotificar,
    onPedirLogin,
}: HomePageProps) {
    const { ehFavorita, alternarFavorito } = useAuth();
    const { musicaAtual, tocando, selecionarMusica } = usePlayer();

    const [generoAtivo, setGeneroAtivo] = useState<string>('Todos');
    const [indiceCarrossel, setIndiceCarrossel] = useState<number>(0);

    const musicasFiltradas =
        generoAtivo === 'Todos'
            ? musicas
            : musicas.filter((m) => m.generos.some((g) => g.nome === generoAtivo));
    const total = musicasFiltradas.length;
    const indiceSeguro = total > 0 ? ((indiceCarrossel % total) + total) % total : 0;

    function moverCarrossel(direcao: number) {
        if (total === 0) return;
        setIndiceCarrossel((atual) => (atual + direcao + total) % total);
    }

    async function clicarFavorito(musica: Musica) {
        const res = await alternarFavorito(musica.id);
        if (res === 'nao-logado') {
            onNotificar('Faça login para salvar músicas favoritas.');
            onPedirLogin();
        } else if (res === 'adicionado') {
            onNotificar(`"${musica.titulo}" adicionada às favoritas.`);
        } else {
            onNotificar(`"${musica.titulo}" removida das favoritas.`);
        }
    }
    const offsetsVisiveis =
        total >= 5 ? [-2, -1, 0, 1, 2] : total >= 3 ? [-1, 0, 1] : total > 0 ? [0] : [];
    const musicaCentral = total > 0 ? musicasFiltradas[indiceSeguro] : null;

    return (
        <div className="od-stack" style={{ '--od-gap': '28px' } as CSSProperties}>
            {/* CARROSSEL DE CURIOSIDADES */}
            <section className="coverflow-section" aria-label="Curiosidades em destaque">
                <div className="od-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <div>
                        <h1 className="section-heading">Histórias &amp; Curiosidades do Acervo</h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                            Descubra os bastidores, gravações e detalhes por trás de cada faixa.
                        </p>
                    </div>
                </div>

                {total === 0 ? (
                    <div className="surface-card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
                        Nenhuma música encontrada neste gênero.
                    </div>
                ) : (
                    <>
                        <div className="coverflow-stage">
                            {total > 1 && (
                                <button
                                    type="button"
                                    className="cf-nav-arrow prev"
                                    aria-label="Curiosidade anterior"
                                    onClick={() => moverCarrossel(-1)}
                                >
                                    <Icon name="chevron-left" size={18} />
                                </button>
                            )}

                            <div className="coverflow-track">
                                {offsetsVisiveis.map((off) => {
                                    const idx = (indiceSeguro + off + total) % total;
                                    const m = musicasFiltradas[idx];
                                    const central = off === 0;

                                    return (
                                        <div
                                            key={`${m.id}-${off}`}
                                            className="cf-card"
                                            data-offset={off}
                                            role="button"
                                            tabIndex={central ? 0 : -1}
                                            onClick={() => (central ? onAbrirMusica(m.id) : setIndiceCarrossel(idx))}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault();
                                                    if (central) onAbrirMusica(m.id);
                                                    else setIndiceCarrossel(idx);
                                                }
                                            }}
                                        >
                                            <div className="cf-card-media">
                                                <img
                                                    className="od-media od-media-cover"
                                                    src={m.albumCapaUrl || 'https://placehold.co/600x600/E8EFF7/1D4ED8?text=Acervo'}
                                                    alt={`Capa de ${m.albumTitulo ?? m.titulo}`}
                                                />
                                                <div className="cf-card-scrim">
                                                    <div className="od-stack od-fill" style={{ '--od-gap': '4px' } as CSSProperties}>
                                                        <span
                                                            style={{
                                                                fontSize: '0.68rem',
                                                                fontWeight: 700,
                                                                letterSpacing: '0.06em',
                                                                textTransform: 'uppercase',
                                                                color: '#93C5FD',
                                                            }}
                                                        >
                                                            Curiosidade · {formatarDataAlbum(m.albumDataLancamento, m.albumDataPrecisao)}
                                                        </span>
                                                        <strong className="cf-title od-truncate">{m.titulo}</strong>
                                                        <span className="cf-artist od-truncate">{m.artistas.join(', ')}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {total > 1 && (
                                <button
                                    type="button"
                                    className="cf-nav-arrow next"
                                    aria-label="Próxima curiosidade"
                                    onClick={() => moverCarrossel(1)}
                                >
                                    <Icon name="chevron-right" size={18} />
                                </button>
                            )}
                        </div>

                        {/* PAINEL DE CURIOSIDADE DA FAIXA EM DESTAQUE NO CARROSSEL */}
                        {musicaCentral && (
                            <div
                                className="surface-card"
                                style={{
                                    maxWidth: 760,
                                    margin: '0 auto',
                                    width: '100%',
                                    padding: '18px 22px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 10,
                                }}
                            >
                                <div className="od-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                                    <div className="od-cluster">
                                        {musicaCentral.generos.map((g) => (
                                            <span key={g.id} className="genre-chip">
                                                {g.nome}
                                            </span>
                                        ))}
                                        {musicaCentral.albumTitulo && (
                                            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                                Álbum: <strong>{musicaCentral.albumTitulo}</strong>
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type='button'
                                        className='mini-arrow-btn'
                                        aria-label="Favoritar faixa em destaque"
                                        aria-pressed={ehFavorita(musicaCentral.id)}
                                        onClick={() => clicarFavorito(musicaCentral)}
                                    >
                                        <Icon
                                            name={ehFavorita(musicaCentral.id) ? 'heart-fill' : 'heart'}
                                            size={15}
                                        />
                                    </button>

                                    <button
                                        type='button'
                                        className='btn-secondary'
                                        style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.82rem' }}
                                        onClick={() => selecionarMusica(musicaCentral, true)}
                                    >
                                        <Icon
                                            name={musicaAtual?.id === musicaCentral.id && tocando ? 'pause' : 'play'}
                                            size={14}
                                        />
                                        <span>
                                            {musicaAtual?.id === musicaCentral.id && tocando ? 'Pausar' : 'Ouvir'}
                                        </span>
                                    </button>

                                    <button
                                        type='button'
                                        className='btn-primary'
                                        style={{ minHeight: 36, padding: '6px 14px', fontSize: '0.82rem' }}
                                        onClick={() => onAbrirMusica(musicaCentral.id)}
                                    >
                                        Ler ficha completa
                                    </button>
                                </div>

                                <p style={{ color: 'var(--text-main)', fontSize: '0.96rem', lineHeight: 1.65 }}>
                                    {musicaCentral.descricao || 'Clique em "Ler ficha completa" para explorar a ficha técnica e a letra desta faixa.'}
                                </p>
                            </div>
                        )}
                    </>
                )}
            </section>

            {/* PÍLULAS DE GÊNERO */}
            <section className="od-stack" style={{ '--od-gap': '14px' } as CSSProperties}>
                <div className="od-cluster" role="group" aria-label="Filtrar por gênero">
                    {['Todos', ...generos.map((g) => g.nome)].map((nome) => (
                        <button
                            key={nome}
                            type="button"
                            className="genre-pill-btn"
                            aria-pressed={generoAtivo === nome}
                            onClick={() => {
                                setGeneroAtivo(nome);
                                setIndiceCarrossel(0);
                            }}
                        >
                            {nome}
                        </button>
                    ))}
                </div>

                {/* GRADE DE CARDS COM PRÉVIA DE CURIOSIDADE */}
                <div
                    className="od-grid"
                    style={{
                        '--od-cols': 3,
                        '--od-gap': '16px',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    } as CSSProperties}
                >
                    {musicasFiltradas.map((m) => {
                        const favorita = ehFavorita(m.id);
                        const tocandoEsta = musicaAtual?.id === m.id && tocando;

                        return (
                            <article
                                key={m.id}
                                className="surface-card"
                                style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}
                            >
                                <div
                                    className="od-row"
                                    style={{ '--od-gap': '12px', cursor: 'pointer' } as CSSProperties}
                                    onClick={() => onAbrirMusica(m.id)}
                                >
                                    <img
                                        src={m.albumCapaUrl || 'https://placehold.co/200x200/E8EFF7/1D4ED8?text=♪'}
                                        alt={m.titulo}
                                        style={{ width: 64, height: 64, borderRadius: 12, objectFit: 'cover', flex: 'none' }}
                                    />
                                    <div className="od-field od-fill">
                                        <strong className="od-truncate" style={{ fontFamily: 'var(--font-display)', fontSize: '0.96rem' }}>
                                            {m.titulo}
                                        </strong>
                                        <span className="od-truncate" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                            {m.artistas.join(', ')}
                                        </span>
                                        <span className="od-truncate" style={{ fontSize: '0.75rem', color: 'var(--accent-secondary)' }}>
                                            {m.albumTitulo ?? 'Single'}
                                        </span>
                                    </div>
                                </div>

                                <p className="od-clamp-2" style={{ fontSize: '0.86rem', color: 'var(--text-muted)', flex: 1 }}>
                                    {m.descricao || 'Explore a ficha técnica, curiosidades e letra sincronizada.'}
                                </p>

                                <div className="od-row" style={{ justifyContent: 'space-between' }}>
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.78rem' }}
                                        onClick={() => onAbrirMusica(m.id)}
                                    >
                                        Ver curiosidade
                                    </button>

                                    <div className="od-row" style={{ '--od-gap': '6px' } as CSSProperties}>
                                        <button
                                            type="button"
                                            className="mini-arrow-btn"
                                            aria-label="Favoritar"
                                            aria-pressed={favorita}
                                            onClick={() => clicarFavorito(m)}
                                        >
                                            <Icon name={favorita ? 'heart-fill' : 'heart'} size={15} />
                                        </button>
                                        <button
                                            type="button"
                                            className="mini-arrow-btn"
                                            aria-label={tocandoEsta ? 'Pausar' : 'Ouvir'}
                                            onClick={() => selecionarMusica(m, true)}
                                        >
                                            <Icon name={tocandoEsta ? 'pause' : 'play'} size={14} />
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}