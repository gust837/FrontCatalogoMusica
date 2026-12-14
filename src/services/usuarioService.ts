import type { AvatarCategoria, Usuario } from "../types/usuario";
import { api } from "./api";

export const usuarioService = {
    async obterMeuPerfil(): Promise<Usuario>{
            const {data} = await api.get<Usuario>('/Usuario/meu-perfil');
            return data;
    },

    async atualizarMeuPerfil(payload: {
        nome: string;
        email: string;
        senha?: string;
    }): Promise<void>{
        await api.put('/Usuario/meu-perfil', payload);
    },

    async listarAvatares(): Promise<AvatarCategoria[]> {
        const {data} = await api.get<AvatarCategoria[]>('/Usuario/avatares');
        return data;
    },

    async selecionarAvatar(fotoUrl: string): Promise<string> {
        const {data} = await api.put<{fotoUrl: string}>('/Usuario/meu-perfil/avatar', { fotoUrl });
        return data.fotoUrl;
    },

    async uploadFotoPerfil(arquivo: File): Promise<string> {
        const form = new FormData();
        form.append('arquivo', arquivo);
        const {data} = await api.post<{fotoUrl: string}>(
            '/Usuario/meu-perfil/foto',
            form
        );
        return data.fotoUrl;
    },

    async removerFotoPerfil(): Promise<void> {
        await api.delete('/Usuario/meu-perfil/foto');
    },

    async listarTodos(): Promise<Usuario[]>{
        const {data} = await api.get<Usuario[]>('/Usuario');
        return data;
    },

    async cadastrar(payload: { nome: string; email: string; senha: string }): Promise<Usuario>{
        const {data} = await api.post<Usuario>('/Usuario', {
            nome: payload.nome,
            email: payload.email,
            senha: payload.senha,
            perfil: 'USER',
            ativo: true,
        });
        return data;
    },

    async cadastrarPorAdmin(payload: { nome: string; email: string; senha: string }): Promise<Usuario>{
        return usuarioService.cadastrar(payload);
    },

    async atualizarPorAdmin(id:number, payload: {nome: string; email: string; perfil: 'ADMIN' | 'USER'; ativo: boolean; senha?: string}): Promise<void>{
        await api.put(`/Usuario/${id}`, payload);
    },

    async desativar(id: number): Promise<void>{
        await api.delete(`/Usuario/${id}`);
    },
};