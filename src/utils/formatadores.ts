const MESES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez' ];

export function formatarDuracaoMs(ms: number): string{
    const totalSeg = Math.max(0, Math.floor(ms / 1000));
    const min = Math.floor(totalSeg / 60);
    const seg = totalSeg % 60;
    return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

export function formatarSegundos(segundos: number): string{
    return formatarDuracaoMs(Math.max(0, segundos) * 1000);
}

export function formatarDataAlbum(data?: string | null, precisao?: string | null): string {
    if(!data) return '-';
    const [ano, mes, dia] = data.split('-').map(Number);
    if(precisao === 'year') return String(ano);
    if(precisao === 'month') return `${MESES_PT[(mes || 1) - 1]} ${ano}`;
    return `${String(dia || 1).padStart(2, '0')} ${MESES_PT[(mes || 1) - 1]} ${ano}`;
}

export function obterIniciais(nome: string): string {
    return nome.trim().split(/\s+/).slice(0,2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

