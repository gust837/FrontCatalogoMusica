import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from './Icons';

interface GenreStripProps {
  opcoes: string[];
  selecionado: string;
  onSelecionar: (nome: string) => void;
  ariaLabel?: string;
  style?: CSSProperties;
}

export function GenreStrip({
  opcoes,
  selecionado,
  onSelecionar,
  ariaLabel = 'Filtrar por gênero',
  style,
}: GenreStripProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [podeVoltar, setPodeVoltar] = useState(false);
  const [podeAvancar, setPodeAvancar] = useState(false);

  const atualizarSetas = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    setPodeVoltar(el.scrollLeft > 4);
    setPodeAvancar(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    atualizarSetas();
    const el = stripRef.current;
    if (!el) return;

    const observer = new ResizeObserver(atualizarSetas);
    observer.observe(el);
    window.addEventListener('resize', atualizarSetas);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', atualizarSetas);
    };
  }, [opcoes.length, atualizarSetas]);

  function rolar(direcao: -1 | 1) {
    const el = stripRef.current;
    if (!el) return;
    const deslocamento = Math.max(200, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: direcao * deslocamento, behavior: 'smooth' });
  }

  return (
    <div className="pill-strip-wrap" style={style}>
      {podeVoltar && (
        <button
          type="button"
          className="pill-strip-arrow prev"
          aria-label="Ver gêneros anteriores"
          onClick={() => rolar(-1)}
        >
          <Icon name="chevron-left" size={15} />
        </button>
      )}

      <div
        ref={stripRef}
        className="pill-strip"
        role="group"
        aria-label={ariaLabel}
        onScroll={atualizarSetas}
      >
        {opcoes.map((nome) => (
          <button
            key={nome}
            type="button"
            className="genre-pill-btn"
            aria-pressed={selecionado === nome}
            onClick={() => onSelecionar(nome)}
          >
            {nome}
          </button>
        ))}
      </div>

      {podeAvancar && (
        <button
          type="button"
          className="pill-strip-arrow next"
          aria-label="Ver mais gêneros"
          onClick={() => rolar(1)}
        >
          <Icon name="chevron-right" size={15} />
        </button>
      )}
    </div>
  );
}
