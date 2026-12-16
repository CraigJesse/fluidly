import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

// Global styles load once here, so they apply to every page
import './styles/variables.css';
import './styles/global.css';
import './styles.css';

import App from './App.jsx';

// Mounts the app into <div id="root"> from index.html.
// BrowserRouter enables page navigation (needed by NavLink and Link).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
