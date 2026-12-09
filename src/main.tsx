import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { CatalogoProvider } from './contexts/CatalogoContext';
import { PlayerProvider } from './contexts/PlayerContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CatalogoProvider>
          <PlayerProvider>
            <App />
          </PlayerProvider>
        </CatalogoProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);