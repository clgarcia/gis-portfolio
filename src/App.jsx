import React, { useEffect, useRef, useState } from 'react';
import { asset, safeLink } from './content.js';
import { noteSections, noteReadTime } from './notes.js';
const Arrow = () => <span aria-hidden="true">↗</span>;
function useReveal(route) {
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: 0.08 });
    document.querySelectorAll('[data-reveal]').forEach(el => { el.classList.add('will-reveal'); observer.observe(el); });
    return () => observer.disconnect();
  }, [route]);
}
function ExternalLink({ href, children, ...props }) {
  const url = safeLink(href); return url ? <a {...props} href={url} target="_blank" rel="noopener noreferrer">{children}<Arrow/></a> : null;
}
function ProjectCard({ project, index }) {
  const [flipped, setFlipped] = useState(false), front = useRef(), back = useRef(), dialog = useRef();
  const flip = value => { setFlipped(value); requestAnimationFrame(() => (value ? back : front).current?.focus()); };
  return <article className={`project-card ${flipped ? 'flipped' : ''}`} onKeyDown={e => { if (e.key === 'Escape' && flipped && !dialog.current?.open) flip(false); }}>
    <div className="flipper">
      <div className="card-face card-front" aria-hidden={flipped} inert={flipped}>
        <div className="project-image"><img src={asset(project.image)} alt={project.imageAlt} loading="lazy" width="900" height="600"/><span className="image-label">{project.category}</span><span className="card-index">{String(index + 1).padStart(2, '0')}</span></div>
        <div className="card-copy"><p className="impact">{project.impact}</p><h3>{project.title}</h3><p>{project.summary}</p><span className="card-action">Turn over the story <span aria-hidden="true">↻</span></span></div>
        <button className="card-hit" ref={front} onClick={() => flip(true)} aria-label={`Turn over: ${project.title}`} aria-expanded={flipped}/>
      </div>
      <div className="card-face card-back" aria-hidden={!flipped} inert={!flipped}>
        <div className="back-top"><span className="eyebrow">{project.category} / The story</span><button ref={back} className="icon-button" onClick={() => flip(false)} aria-label={`Show front of ${project.title}`}>↶</button></div>
        <h3>{project.title}</h3><dl>{[['Goal', project.goal], ['What I built', project.contribution], ['Result', project.result], ['Lesson', project.lesson]].map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
        <p className="tools">{project.tools}</p><div className="back-actions"><button className="text-button" onClick={() => dialog.current.showModal()}>View project image <Arrow/></button><ExternalLink href={project.link} className="text-link">Open project</ExternalLink></div>
      </div>
    </div>
    <dialog ref={dialog} className="image-dialog" onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}><div className="dialog-toolbar"><h3>{project.title}</h3><button autoFocus onClick={() => dialog.current.close()} aria-label="Close image">Close ×</button></div><img src={asset(project.image)} alt={project.imageAlt}/><p>{project.imageAlt}</p></dialog>
  </article>;
}
function Work({ content }) {
  const [filter, setFilter] = useState('All work');
  const projects = content.projects.filter(p => p.published).sort((a, b) => Number(b.featured) - Number(a.featured));
  const categories = ['All work', ...new Set(projects.map(p => p.category))];
  const shown = filter === 'All work' ? projects : projects.filter(p => p.category === filter);
  return <>
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow"><span className="status-dot"/> {content.profile.role}</p><h1>{content.profile.headline.split('\n').map((line, i) => <React.Fragment key={i}>{i > 0 && <br/>}<span className={i > 0 ? 'accent-text' : ''}>{line}</span></React.Fragment>)}</h1><p className="hero-intro">{content.profile.intro}</p><a className="primary-button" href="#selected-work" onClick={e => { e.preventDefault(); document.getElementById('selected-work')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }}>Explore selected work <span aria-hidden="true">↓</span></a><a className="hero-secondary" href="#about">A little about me <Arrow/></a></div>
      <div className="hero-art" aria-hidden="true"><svg viewBox="0 0 600 600"><defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#416457" strokeWidth=".5"/></pattern></defs><rect width="600" height="600" fill="url(#grid)"/>{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-100+i*16} 600 C${70+i*10} ${400-i*8},${-50+i*22} ${50+i*5},${200+i*25} ${50+i*7} S${450+i*10} ${350+i*5},${650+i*10} ${150+i*20}`} fill="none" stroke={i % 4 === 0 ? '#9cbd72' : '#527658'} strokeWidth={i % 4 === 0 ? '1.5' : '.7'}/>)}<path d="M120 405 252 313 336 359 456 206" stroke="#d7ef8b" strokeWidth="2" strokeDasharray="5 7" fill="none"/>{[[120,405],[252,313],[336,359],[456,206]].map(([x,y],i) => <g key={i}><circle cx={x} cy={y} r="18" fill="#cfed83" opacity=".15"/><circle cx={x} cy={y} r="5" fill="#d7ef8b"/></g>)}</svg><div className="art-label"><span className="eyebrow">The intersection of</span><strong>Data. Place. Possibility.</strong></div><span className="art-coordinate">SPATIAL THINKING / PRACTICAL SOLUTIONS</span></div>
    </section>
    <div className="specialties" aria-label="Areas of work"><span>Automation</span><span>Database Management</span><span>Web GIS</span><span>Data Visualization</span></div>
    <section className="work-section" id="selected-work"><div className="section-heading"><div><p className="eyebrow">A few things I’ve built</p><h2>Selected work<span className="count"> / {String(projects.length).padStart(2,'0')}</span></h2></div><p>Start with the visual.<br/>Flip for the thinking behind it.</p></div><div className="filter-bar" aria-label="Filter projects">{categories.map(category => <button key={category} onClick={() => setFilter(category)} aria-pressed={filter === category}>{category}</button>)}</div><p className="sr-only" role="status">{shown.length} projects shown</p><div className="project-grid">{shown.map(p => <ProjectCard key={p.id} project={p} index={projects.indexOf(p)}/>)}</div>{shown.length === 0 && <p>No projects published yet.</p>}</section>
    <section className="journal-teaser" data-reveal><div><p className="eyebrow">Beyond the finished project</p><h2>The experiments.<br/>The useful mistakes.</h2></div><div><p>Short notes on workflows, things I’m learning, and the details that make GIS work better.</p><a className="text-link" href="#notes">Read the field notes <Arrow/></a></div></section>
  </>;
}
function About({ content }) {
  const startYear = value => Number(value.split(/[-–]/)[0]);
  const endYear = value => Number(value.split(/[-–]/).pop());

  const dated = content.events
  .filter(event => event.published && event.year)
  .sort((a, b) =>
    endYear(b.year) - endYear(a.year) ||
    startYear(b.year) - startYear(a.year)
  );
  const undated = content.events.filter(e => e.published && !e.year);
  return <>
    <section className="about-hero page-section"><div><p className="eyebrow">The person behind the projects</p><h1>Hi, I’m {content.profile.name.split(' ')[0]}.<br/><span className="accent-text">I think spatially.</span></h1><p className="lead">{content.profile.about}</p><p>{content.profile.personal}</p></div>{content.profile.portrait && <div className="portrait-wrap"><img src={asset(content.profile.portrait)} alt={content.profile.name} width="500" height="600"/><span>Maps are the work.<br/>Curiosity is the starting point.</span></div>}</section>
    <section className="skills-section"><p className="eyebrow">My toolkit</p><div className="skill-list">{content.profile.skills.split(',').map(s => <span key={s}>{s.trim()}</span>)}</div></section>
    <section className="timeline-section"><div className="section-heading"><div><p className="eyebrow">Experience, in perspective</p><h2>A path through GIS.</h2></div><p>People, places, and projects<br/>that shaped the way I work.</p></div><div className="timeline">{dated.map(event => <article className="timeline-entry" key={event.id} data-reveal><span className="timeline-year">{event.year}</span><div><p className="eyebrow">{event.subtitle}</p><h3>{event.title}</h3><p>{event.body}</p></div></article>)}</div>{undated.length > 0 && <><p className="eyebrow undated-label">More of the story</p><div className="undated-grid">{undated.map(event => <article key={event.id} data-reveal><p className="eyebrow">{event.subtitle}</p><h3>{event.title}</h3><p>{event.body}</p></article>)}</div></>}{!dated.length && !undated.length && <p>More of the story is coming soon.</p>}</section>
  </>;
}
function dateLabel(date) { return date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' }) : 'Project reflection'; }
export function NoteBody({ post }) {
  return <div className="note-body">{noteSections(post).map(section => section.type === 'text' ? <section className="note-text-section" key={section.id}>{section.heading && <h3>{section.heading}</h3>}{section.text.split(/\n\s*\n/).map((paragraph,i) => <p key={i}>{paragraph}</p>)}</section> : <Screenshot section={section} key={section.id}/>)}</div>;
}
function Screenshot({ section }) {
  const dialog = useRef();
  if (!section.image) return null;
  return <figure className="note-screenshot"><button className="screenshot-button" onClick={() => dialog.current.showModal()} aria-label={`Enlarge screenshot: ${section.alt}`}><img src={asset(section.image)} alt={section.alt} loading="lazy"/><span aria-hidden="true">View full size ↗</span></button>{section.caption && <figcaption>{section.caption}</figcaption>}<dialog className="image-dialog" ref={dialog} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}><div className="dialog-toolbar"><h3>{section.caption || 'Screenshot'}</h3><button autoFocus onClick={() => dialog.current.close()} aria-label="Close screenshot">Close ×</button></div><img src={asset(section.image)} alt={section.alt}/>{section.caption && <p>{section.caption}</p>}</dialog></figure>;
}
function Notes({ content, postId }) {
  const posts = content.posts.filter(p => p.published).sort((a,b) => b.date.localeCompare(a.date));
  const [expanded,setExpanded] = useState(() => new Set(postId ? [postId] : []));
  const articleRefs = useRef(new Map());
  const found = posts.some(p => p.id === postId);
  useEffect(() => {
    if (!postId || !found) return;
    setExpanded(old => new Set([...old,postId]));
    const frame = requestAnimationFrame(() => articleRefs.current.get(postId)?.scrollIntoView({ behavior:'auto', block:'start' }));
    return () => cancelAnimationFrame(frame);
  }, [postId,found]);
  function setOpen(id,open) { setExpanded(old => { if (old.has(id) === open) return old; const next=new Set(old); if(open) next.add(id); else next.delete(id); return next; }); }
  function collapse(id) { setOpen(id,false); requestAnimationFrame(() => { const article=articleRefs.current.get(id); article?.querySelector('summary')?.focus(); article?.scrollIntoView({behavior:'auto',block:'start'}); }); }
  const allOpen = posts.length > 0 && posts.every(p => expanded.has(p.id));
  return <section className="page-section notes-section"><div className="notes-heading"><div><p className="eyebrow">An occasional notebook</p><h1>Field notes.<br/><span className="accent-text">Room to explore.</span></h1></div><span className="notebook-mark" aria-hidden="true">Ideas<br/>in the<br/>making.<span>↘</span></span></div><p className="lead">Work in progress, useful discoveries, and the story behind the screenshots. Open a note and settle in.</p>{postId && !found && <p role="status" className="note-not-found">That note isn’t published here. Explore the notes below.</p>}<div className="notes-toolbar"><span>{posts.length} {posts.length === 1 ? 'note' : 'notes'} / updated when there’s something worth sharing</span>{posts.length > 0 && <button className="text-button" onClick={() => setExpanded(allOpen ? new Set() : new Set(posts.map(p => p.id)))}>{allOpen ? 'Collapse all −' : 'Expand all +'}</button>}</div><div className="notes-accordion">{posts.map((post,index) => <article className="note-entry" key={post.id} id={`note-${post.id}`} ref={el => { if(el) articleRefs.current.set(post.id,el); else articleRefs.current.delete(post.id); }}><details open={expanded.has(post.id)} onToggle={e => setOpen(post.id,e.currentTarget.open)}><summary><span className="note-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><span className="note-summary-copy"><span className="eyebrow">{post.category} / {dateLabel(post.date)} / {noteReadTime(post)} min read</span><span className="note-title">{post.title}</span><span className="note-excerpt">{post.excerpt}</span></span><span className="note-toggle" aria-hidden="true"><span className="note-plus">+</span><span className="note-minus">−</span></span></summary><div className="note-expanded"><NoteBody post={post}/><div className="note-end"><a className="text-link" href={`#notes/${post.id}`} aria-label={`Direct link to ${post.title}`}>Link to this note ↗</a><button className="text-button" onClick={() => collapse(post.id)}>Close note ↑</button></div></div></details></article>)}</div>{posts.length === 0 && <p className="empty-state">New field notes will appear here when they’re ready.</p>}</section>;
}
export default function App({ content, route }) {
  const page = route.split('/')[0]; const main = useRef();
  const previous = useRef(page);
  useReveal(route);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.title = `${page === 'about' ? 'About' : page === 'notes' ? 'Field Notes' : 'GIS Portfolio'} | ${content.profile.name}`;
    if (previous.current !== page) { main.current?.focus(); previous.current = page; }
  }, [route, page, content.profile.name]);
  return <><a className="skip-link" href="#main" onClick={e => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a><header className="site-header"><a className="brand" href="#work" aria-label={`${content.profile.name}, home`}><span className="monogram">{content.profile.shortName}</span><span>{content.profile.name}<small>GIS Solutions Engineer</small></span></a><nav aria-label="Main navigation">{[['work','Work'],['about','About'],['notes','Field notes']].map(([path,label]) => <a key={path} href={`#${path}`} aria-current={page === path ? 'page' : undefined}>{label}</a>)}{import.meta.env.DEV && <a className="editor-nav" href="#edit">Edit content</a>}</nav></header><main id="main" ref={main} tabIndex={-1}>{page === 'work' ? <Work content={content}/> : page === 'about' ? <About content={content}/> : page === 'notes' ? <Notes content={content} postId={route.split('/')[1]}/> : <section className="page-section"><h1>Let’s get you back to the map.</h1><a href="#work">View selected work</a></section>}</main><footer><div className="footer-main"><div><p className="eyebrow">Have a spatial problem?</p><h2>Let’s make it useful.</h2></div><div className="contact-links">{content.profile.email && <a className="primary-button" href={`mailto:${encodeURIComponent(content.profile.email)}`}>Get in touch <Arrow/></a>}<ExternalLink href={content.profile.linkedin}>LinkedIn</ExternalLink><ExternalLink href={content.profile.github}>GitHub</ExternalLink>{!content.profile.email && !content.profile.linkedin && !content.profile.github && <a className="text-link" href="#about">Meet the person behind the work <Arrow/></a>}</div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} {content.profile.name}</span><span>Built with curiosity. Grounded in GIS.</span><a href="#work">Back to Home ↑</a></div></footer></>;
}
