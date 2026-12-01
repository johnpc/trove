import React from 'react';
import { createRoot } from 'react-dom/client';
import './lib/amplify';
import App from './App';
import { registerServiceWorker } from './lib/registerServiceWorker';
import { resumeAtBoot } from './state/resume';

// Before the router exists: plan where a launch opens (state/resume.ts) — on a
// phone, Mailboxes with the remembered list to push over it once it is up.
resumeAtBoot();

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Make the app installable as a PWA.
registerServiceWorker();
