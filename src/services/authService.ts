import { api } from "./api";
import type { LoginResposta } from "../types/usuario";

export const authService = {
    async login(email: string, senha: string): Promise<LoginResposta>{
        const  {data} = await api.post<LoginResposta>('/Login', {email, senha});
        return data;
    },
};