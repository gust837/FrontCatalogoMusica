export interface Usuario{
    id: number;
    nome: string;
    email: string;
    perfil: 'ADMIN' | 'USER';
    fotoUrl: string | null;
    ativo: boolean;
    criadoEm: string;
}

export interface LoginResposta{
    token: string;
    usuario: Usuario;
}

export interface AvatarItem{
    nome: string;
    categoria: string;
    url: string;
}
export interface AvatarCategoria{
    categoria: string;
    avatares: AvatarItem[]
}