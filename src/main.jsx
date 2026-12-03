import React, { useEffect, useState, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { validateContent } from './content.js';
import App from './App.jsx';
import { migrateNotes } from './notes.js';
import './style.css';
const Editor = import.meta.env.DEV ? lazy(() => import('./Editor.jsx')) : null;
function Root() {
  const [content, setContent] = useState(null), [error, setError] = useState('');
  const [route, setRoute] = useState(location.hash.slice(1) || 'work');
  useEffect(() => {
    const onHash = () => setRoute(location.hash.slice(1) || 'work');
    window.addEventListener('hashchange', onHash);
    fetch(`${import.meta.env.BASE_URL}content.json`, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('Content file could not be loaded.'); return r.json(); }).then(data => {
      const errors = validateContent(data); if (errors.length) throw new Error(errors[0]); setContent(migrateNotes(data));
    }).catch(e => setError(e.message));
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  if (error) return <main className="load-state"><h1>Something needs a quick fix.</h1><p>{error}</p><p>Check public/content.json, then refresh the page.</p></main>;
  if (!content) return <main className="load-state" aria-live="polite">Loading the portfolio…</main>;
  if (Editor && route === 'edit') return <Suspense fallback={<main className="load-state">Opening the editor…</main>}><Editor content={content} onPreview={setContent}/></Suspense>;
  return <App content={content} route={route}/>;
}
createRoot(document.getElementById('root')).render(<Root/>);
