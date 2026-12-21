import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { loadPublicConfig } from './data/config.js';
import './styles/global.css';
import { applyTheme, getTheme } from './components/ThemeToggle/ThemeToggle.jsx';
applyTheme(getTheme());
loadPublicConfig().finally(() => {
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>
  );
});