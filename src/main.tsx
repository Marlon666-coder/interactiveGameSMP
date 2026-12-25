import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installAudioUnlock } from './audio/engine';
import './index.css';

installAudioUnlock();
if (window.location.search.includes('uji')) void import('./game/debug').then((m) => m.installDebug());
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
