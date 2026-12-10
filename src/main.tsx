import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initPlugins } from './core/plugins';
import { BUILTIN_PLUGINS } from './plugins';
import 'highlight.js/styles/github.css';
import './styles/index.css';

initPlugins(BUILTIN_PLUGINS);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
