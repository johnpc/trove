import React from 'react';
import { createRoot } from 'react-dom/client';
import './lib/amplify';
import App from './App';
import { registerServiceWorker } from './lib/registerServiceWorker';
import { resumeAtBoot } from './state/resume';

// Before the router exists: a launch opens where the person left off without
// a navigation that Ionic could drop (see state/resume.ts).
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
