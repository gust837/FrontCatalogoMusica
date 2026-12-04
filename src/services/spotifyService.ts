import type { SpotifyBuscaItem } from "../types/spotify";
import { api } from "./api";

export const spotifyService = {
    async buscar(q: string, offset = 0): Promise<SpotifyBuscaItem[]>{
        const {data} = await api.get<SpotifyBuscaItem[]>('/Spotify/buscar', {
            params: {q, offset},
        });
        return data;
    },
};