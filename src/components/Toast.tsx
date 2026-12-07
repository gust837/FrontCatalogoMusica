interface ToastProps{
    mensagens: {id: number; texto: string}[];
}

export function Toast({mensagens}: ToastProps){
    if(mensagens.length === 0) return null;

    return (
        <div className="toast-region" aria-live="polite">
            {mensagens.map((m) => (
                <div key={m.id} className="toast-item">{m.texto}</div>
            ))}
        </div>
    );
}