import type { LetraResposta, Musica, PaginacaoMusicas } from "../types/musica";
import type { ImportarSpotifyPayload } from "../types/spotify";
import { api } from "./api";

export interface MusicaFormPayload{
    titulo: string;
    descricao?: string | null;
    duracao: number;
    spotifyId?: string | null;
    albumTitulo?: string | null;
    albumDataLancamento?: string | null;
    albumDataPrecisao?: string | null;
    albumCapaUrl?: string | null;
    nomeArtistas: string[];
    idGeneros: number[];
}

export const musicaService = {
    async listar(params?: {
        pagina?: number;
        tamanhoPagina?: number;
        busca?: string;
        generoId?: number;
        artista?: string;
        ordenacao?: 'recente' | 'titulo' | 'ano';
    }) : Promise<PaginacaoMusicas> {
        const {data} = await api.get<PaginacaoMusicas>('/Musica', {params});
        return data;
     },

     async buscarPorId(id:number): Promise<Musica> {
        const {data} = await api.get<Musica>(`/Musica/${id}`);
        return data;
     },

     async obterLetra(musicaId: number): Promise<LetraResposta> {
        const {data} = await api.get<LetraResposta>(`/Musica/${musicaId}/letra`);
        return data;
     },

     async obterAudioAlternativo(musicaId: number, excluirIds: string[]): Promise<string[]> {
        const {data} = await api.get<{youtubeCandidatos: string[]}>(`/Musica/${musicaId}/audio-alternativo`, {
            params: { excluir: excluirIds.join(',') },
        });
        return data.youtubeCandidatos ?? [];
     },

     async obterTraducao(musicaId: number): Promise<string | null> {
        const {data} = await api.get<{traducaoPortugues: string | null}>(`/Musica/${musicaId}/traducao`);
        return data.traducaoPortugues;
     },

     async cadastrar(payload: MusicaFormPayload): Promise<Musica>{
        const {data} = await api.post<Musica>('/Musica', payload);
        return data;
     },

     async atualizar(id:number, payload: MusicaFormPayload): Promise<void>{
        await api.put(`/Musica/${id}`, payload);
     },

     async excluir(id:number): Promise<void>{
        await api.delete(`/Musica/${id}`);
     },

     async excluirEmLote(ids: number[]): Promise<number>{
        const {data} = await api.post<{removidas: number}>('/Musica/excluir-lote', { ids });
        return data.removidas;
     },

     async importarDoSpotify(payload: ImportarSpotifyPayload): Promise<Musica>{
        const {data} = await api.post<Musica>('/Musica/importar-spotify', payload);
        return data;
     },
};