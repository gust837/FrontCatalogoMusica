import type { Genero } from "../types/musica";
import { api } from "./api";

export const generoService = {
    async listar(): Promise<Genero[]>{
        const {data} = await api.get<Genero[]>('/Genero');
        return data;
    },

    async cadastrar(nome: string): Promise<Genero> {
        const {data} = await api.post<Genero>('/Genero', {nome});
        return data;
    },

    async atualizar(id: number, nome: string): Promise<void> {
        await api.put(`/Genero/${id}`, {nome});
    },
};