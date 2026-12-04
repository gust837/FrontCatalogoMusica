import type { Musica } from "../types/musica";
import { api } from "./api";

export const favoritoService = {
    async listar(): Promise<Musica[]>{
        const {data} = await api.get<Musica[]>('/Favorito');
        return data;
    },

    async listarIds(): Promise<number[]>{
        const {data} = await api.get<number[]>('/Favorito/ids');
        return data;
    },

    async adicionar(musicaId: number): Promise<void> {
        await api.post(`/Favorito/${musicaId}`);
    },

    async remover(musicaId: number): Promise<void> {
        await api.delete(`/Favorito/${musicaId}`);
    },
};