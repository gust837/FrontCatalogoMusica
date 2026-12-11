export interface Genero{
    id: number;
    nome: string;
}

export interface ArtistaDetalhe{
    id: number;
    nome: string;
    imagemUrl: string | null;
}

export interface Musica{
    id: number;
    spotifyId: string | null;
    titulo: string;
    descricao: string | null;
    duracaoMs: number;
    albumTitulo: string | null;
    albumCapaUrl: string | null;
    albumDataLancamento: string | null;
    albumDataPrecisao: string| null;
    artistas: string[];
    artistasDetalhes?: ArtistaDetalhe[];
    generos: Genero[];
}

export interface PaginacaoMusicas{
    total: number;
    pagina: number;
    tamanhoPagina: number;
    itens: Musica[];
}

export interface LinhaSincronizada{
    tempoSegundos: number;
    tempoFormatado: string;
    texto: string;
}

export interface LetraResposta{
    musicaId: number;
    titulo: string;
    artista: string;
    youtubeVideoId: string | null;
    youtubeCandidatos?: string[];
    temSincronia: boolean;
    letraOriginal: string | null;
    traducaoPortugues: string | null;
    linhasSincronizadas: LinhaSincronizada[];
}