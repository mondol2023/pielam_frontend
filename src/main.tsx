import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';

import { App } from './app/App';
import './styles/global.css';

/*
 * The templates had no equivalent of this file — Django rendered a full page per
 * request, so there was never a moment where a browser had a `<div id="root">`
 * and nothing in it. This is that moment, and the only thing that should ever
 * happen here is mounting `<App />`; everything else (providers, routing) lives
 * inside it so it stays testable without a real DOM root.
 */

const container = document.getElementById('root');
if (container === null) {
  throw new Error('#root element is missing from index.html.');
}

ReactDOM.createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
