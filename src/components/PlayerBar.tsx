import { useMemo, type CSSProperties, type MouseEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { usePlayer, usePlayerProgress } from "../contexts/PlayerContext";
import { Icon } from "./Icons";
import { formatarDuracaoMs, formatarSegundos } from "../utils/formatadores";

const WAVEFORM_BARS = 44;

function gerarAlturasWaveForm(seed: number) : number[]{
    const alturas: number[] = [];
    let s = (seed || 1) * 9301 + 492997;
    for (let i = 0; i < WAVEFORM_BARS; i++){
        s = (s * 16807) % 2147483647;
        const t = i / (WAVEFORM_BARS - 1);
        const envelope = 0.42 + 0.58 * Math.sin(t * Math.PI);
        const wave = 0.55 + 0.45 * Math.abs(Math.sin((i + (seed || 1)) * 0.62));
        const jitter = (s % 100) / 100;
        const pct = Math.round(20 + (envelope * 0.45 + wave * 0.3 + jitter * 0.25) * 76);
        alturas.push(Math.max(20, Math.min(98, pct)));
    }
    return alturas;
}

interface PlayearBarProps {
    onAbrirLetra: (musicaId: number) => void;
    onNotificar: (msg: string) => void;
    onPedirLogin: () => void;
}

export function PlayerBar({ onAbrirLetra, onNotificar, onPedirLogin}: PlayearBarProps){
    const {
        musicaAtual,
        tocando,
        duracaoSegundos,
        alternarPlayPause,
        irParaTempo,
        versoAnterior,
        proximoVerso,
    } = usePlayer();
    const { tempoAtual } = usePlayerProgress();
    const {ehFavorita, alternarFavorito} = useAuth();

    const alturas = useMemo(
        () => gerarAlturasWaveForm(musicaAtual?.id ?? 1),
        [musicaAtual?.id]
    );

    if(!musicaAtual) return null;

    const percentual = duracaoSegundos > 0 ? Math.min(100, (tempoAtual / duracaoSegundos) * 100) : 0;
    const barrasTocadas = Math.round((percentual / 100) * alturas.length);
    const favorita = ehFavorita(musicaAtual.id);

    function aoClicarWaveform(e: MouseEvent<HTMLDivElement>){
        const rect = e.currentTarget.getBoundingClientRect();
        const proporcao = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        irParaTempo(proporcao * duracaoSegundos);
    }

    async function aoFavoritar() {
        if(!musicaAtual) return;
        const res =  await alternarFavorito(musicaAtual.id);
        if(res === 'nao-logado'){
            onNotificar('Faça login para salvar músicas favoritas.');
            onPedirLogin();
        }else if (res === 'adicionado'){
            onNotificar(`"${musicaAtual.titulo}" adicionada às favoritas.`);
        }else{
            onNotificar(`"${musicaAtual.titulo}" removida das favoritas.`);
        }
    }

    return (
        <footer className="player-bar" aria-label="Player compacto">
            <button type="button" className="player-now-btn" title="Abrir ficha técnica e letra" onClick={() => onAbrirLetra(musicaAtual.id)}>
                <span className="player-thumb">
                    <img src={musicaAtual.albumCapaUrl || 'https://placehold.co/300x300/E8EFF7/1D4ED8?text=♪'} alt={`Capa de ${musicaAtual.albumTitulo ?? musicaAtual.titulo}`} className="od-media od-media-cover" />
                </span>
                <span className="od-field od-fill">
                    <strong className="od-truncate" style={{fontFamily: 'var(--font-display)', fontSize: '0.84rem', lineHeight: 1.25}}>
                        {musicaAtual.titulo}
                    </strong>
                    <span className="od-truncate" style={{fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.2}}>
                        {musicaAtual.artistas.join(', ')}
                    </span>
                </span>
            </button>

            <div className="player-center">
                <div className="player-controls">
                    <button type="button" className="player-step-btn" aria-label="Verso anterior" onClick={versoAnterior}>
                        <Icon name="prev" size={14}/>
                    </button>

                    <button type="button" className="player-play-btn" aria-label={tocando ? 'Pausar faixa' : 'Reproduzir faixa'} onClick={alternarPlayPause}>
                        <Icon name={tocando ? 'pause' : 'play'} size={15}/>
                    </button>

                    <button type="button" className="player-step-btn" aria-label="Próximo verso" onClick={proximoVerso}>
                        <Icon name="next" size={14}/>
                    </button>
                </div>

                <div className="player-scrubber-warp">
                    <span className="wave-time">{formatarSegundos(tempoAtual)}</span>
                    <div className={`waveform-rail ${tocando ? 'is-playing' : ''}`} role="slider" tabIndex={0} aria-label="Progresso da faixa" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percentual)} onClick={aoClicarWaveform} onKeyDown={(e) => {
                        if(e.key === 'ArrowRight') irParaTempo(tempoAtual + 5);
                        if(e.key === 'ArrowLeft') irParaTempo(tempoAtual - 5);
                    }}>
                        {alturas.map((h, i) => {
                            const tocada = i < barrasTocadas;
                            const cabeca =  barrasTocadas > 0 && i === barrasTocadas - 1;

                            return (
                                <span key={i} className={`wave-bar ${tocada ? 'is-played' : ''} ${cabeca ? 'is-head' : ''}`} style={{'--bar-h': `${h}%`} as CSSProperties}/>
                            );
                        })}
                    </div>
                    <span className="wave-time">{formatarDuracaoMs(musicaAtual.duracaoMs)}</span>
                </div>
            </div>

            <div className="player-right">
                <button type="button" className="mini-arrow-btn" aria-label="Favoritar faixa atual" aria-pressed={favorita} onClick={aoFavoritar}>
                    <Icon name={favorita ? 'heart-fill' : 'heart'} size={15}/>
                </button>

                <button type="button" className="btn-secondary" style={{minHeight: 32, padding: '4px 12px', fontSize: '0.76rem'}} onClick={() => onAbrirLetra(musicaAtual.id)}>Letra</button>
            </div>
        </footer>
    )
}