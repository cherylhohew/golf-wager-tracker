import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// Block iOS Safari pinch-to-zoom while keeping single-finger scrolling and rapid taps smooth
const preventPinch = (e: Event) => {
  e.preventDefault();
};

document.addEventListener('gesturestart', preventPinch, { passive: false });
document.addEventListener('gesturechange', preventPinch, { passive: false });
document.addEventListener('gestureend', preventPinch, { passive: false });

document.addEventListener(
  'touchmove',
  (e: TouchEvent) => {
    if (e.touches.length > 1) {
      e.preventDefault();
    }
  },
  { passive: false }
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
