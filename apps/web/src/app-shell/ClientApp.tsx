'use client';
import dynamic from 'next/dynamic';

// The app reads browser-only state (localStorage, WebGL), so it renders on the client.
const App = dynamic(() => import('./Workspace').then(m => m.App), {
  ssr: false,
  loading: () => <div className="boot-loading">Loading Atrium…</div>,
});

export function ClientApp() {
  return <App />;
}
