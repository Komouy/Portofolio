import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/base.css';
import './styles/pixel-core.css';
import './styles/contact-chat.css';
import './styles/arcade-game.css';
import './styles/project-manager.css';
import './styles/project-preview.css';
import './styles/responsive.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
