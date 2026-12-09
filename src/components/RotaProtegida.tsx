import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface RotaProtegidaProps {
  children: ReactNode;
  somenteAdmin?: boolean;
}

export function RotaProtegida({ children, somenteAdmin = false }: RotaProtegidaProps) {
  const { usuario, ehAdmin, carregandoAuth } = useAuth();
  const location = useLocation();

  if (carregandoAuth) {
    return (
      <div className="surface-card" style={{ padding: '24px', textAlign: 'center' }}>
        Verificando permissões...
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" state={{ origem: location.pathname }} replace />;
  }

  if (somenteAdmin && !ehAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
