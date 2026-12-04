export interface SpotifyBuscaItem{
    spotifyTrackId: string;
    titulo: string;
    artistas: string;
    album: string;
    capaUrl: string | null;
    duracaoMs: number;
}

export interface ImportarSpotifyPayload{
    spotifyTrackId: string;
    descricao: string;
    idGeneros: number[]
}