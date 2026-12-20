import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { openLinkFromAddress } from './share/link';
import { useAppStore } from './state/store';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing');

// Before the first render, so that a shared map is there at once. Only once, unlike an effect.
const validLink = openLinkFromAddress();
// Saves the map of a first visit too; otherwise a reload would bring another one.
useAppStore.setState({});

createRoot(root).render(
  <StrictMode>
    <App invalidLink={!validLink} />
  </StrictMode>,
);
