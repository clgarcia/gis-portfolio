import React, { useEffect, useRef, useState } from 'react';
import { fields, validateContent, asset } from './content.js';
import './editor.css';
import NoteSectionsEditor from './NoteSectionsEditor.jsx';
import { migrateNotes } from './notes.js';
const key = 'cody-gis-portfolio-draft-v1';
const clone = value => JSON.parse(JSON.stringify(value));
export function fresh(group) {
  const item = Object.fromEntries(Object.entries(fields[group]).map(([name,[, limit]]) => [name, limit === 'boolean' ? false : limit === 'sections' ? [] : '']));
  item.id = `${group.slice(0,-1)}-${Date.now().toString(36)}`;
  item.title = group === 'projects' ? 'New project' : group === 'events' ? 'New timeline event' : 'New field note';
  if (group === 'projects') { item.category = 'Web GIS'; item.image = 'images/field-map.svg'; item.imageAlt = 'Illustrative field map'; }
  if (group === 'posts') { item.category = 'In progress'; item.date = `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`; }
  return item;
}
export default function Editor({ content, onPreview }) {
  const [draft,setDraft] = useState(() => { try { const value = JSON.parse(localStorage.getItem(key)); return value && !validateContent(value).length ? migrateNotes(value) : migrateNotes(clone(content)); } catch { return migrateNotes(clone(content)); } });
  const [group,setGroup] = useState('projects'), [selected,setSelected] = useState(0), [status,setStatus] = useState(''), [folder,setFolder] = useState(null), [busy,setBusy] = useState(false);
  const importRef = useRef(), imageRef = useRef(), imageTarget = useRef();
  const requestImage = sectionId => { imageTarget.current = { group, entryId: item?.id, sectionId }; imageRef.current.click(); };
  const errors = validateContent(draft), items = group === 'profile' ? [draft.profile] : draft[group], item = items[selected];
  useEffect(() => { try { localStorage.setItem(key,JSON.stringify(draft)); } catch { setStatus('Browser draft storage is unavailable. Export your JSON to keep a copy.'); } }, [draft]);
  useEffect(() => { document.title = 'Local content editor | GIS Portfolio'; }, []);
  const change = (name,value) => { setDraft(old => { const next = clone(old); (group === 'profile' ? next.profile : next[group][selected])[name] = value; return next; }); setStatus('Draft updated. Save to the app folder to keep changes in your project.'); };
  const switchGroup = value => { setGroup(value); setSelected(0); setStatus(''); };
  const add = () => { const index=draft[group].length; setDraft(old => ({...old,[group]:[...old[group],fresh(group)]})); setSelected(index); };
  const remove = () => { if (!confirm(`Remove “${item.title}” from this draft? You still need to save the file.`)) return; setDraft(old => ({...old,[group]:old[group].filter((_,i) => i !== selected)})); setSelected(Math.max(0,selected-1)); };
  const move = direction => { const target=selected+direction; if (target < 0 || target >= items.length) return; setDraft(old => { const next=clone(old); [next[group][selected],next[group][target]]=[next[group][target],next[group][selected]]; return next; }); setSelected(target); };
  const check = () => { if (errors.length) { setStatus(`Fix these fields first: ${errors.slice(0,5).join(' ')}`); return false; } return true; };
  async function connect() {
    if (!window.showDirectoryPicker) { setStatus('Use Chrome or Edge to connect a folder. You can still export JSON in this browser.'); return; }
    try {
      const chosen=await window.showDirectoryPicker({mode:'readwrite'});
      const manifest=JSON.parse(await (await (await chosen.getFileHandle('package.json')).getFile()).text());
      if (manifest.name !== 'cody-gis-portfolio') throw new Error('Choose the gis-portfolio app folder containing package.json.');
      const dir=await chosen.getDirectoryHandle('public'); await dir.getFileHandle('content.json'); setFolder(chosen); setStatus(`Connected to ${chosen.name}. Save content writes public/content.json and creates a backup.`);
    } catch(e) { if (e.name !== 'AbortError') setStatus(`Folder not connected: ${e.message}`); }
  }
  async function save() {
    if (!check()) return;
    if (!folder) { setStatus('Connect the gis-portfolio app folder first, or export JSON and replace public/content.json manually.'); return; }
    setBusy(true);
    try {
      const dir=await folder.getDirectoryHandle('public'), handle=await dir.getFileHandle('content.json');
      const old=await (await handle.getFile()).text();
      const backupDir=await folder.getDirectoryHandle('backups',{create:true});
      const backup=await backupDir.getFileHandle(`content-${Date.now()}.json`,{create:true}); const backupStream=await backup.createWritable(); await backupStream.write(old); await backupStream.close();
      const stream=await handle.createWritable(); await stream.write(JSON.stringify(draft,null,2)+'\n'); await stream.close();
      onPreview(clone(draft)); setStatus('Saved public/content.json. A copy of the previous file is in backups/. Preview, then push your changes to GitHub to publish.');
    } catch(e) { setStatus(`Save failed: ${e.message}. Export JSON to keep a copy.`); } finally { setBusy(false); }
  }
  function exportJSON() {
    if (!check()) return; const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)+'\n'],{type:'application/json'})); const a=document.createElement('a'); a.href=url;a.download='content.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); setStatus('JSON downloaded. Replace the app’s public/content.json with this file, then build and publish.');
  }
  async function importJSON(e) {
    const file=e.target.files[0];e.target.value=''; if (!file) return;
    try { if (file.size>2*1024*1024) throw new Error('Maximum JSON file size is 2 MB.'); const data=JSON.parse(await file.text()); const invalid=validateContent(data); if (invalid.length) throw new Error(invalid.slice(0,3).join(' ')); if (!confirm('Replace your current editor draft with this content file?')) return; setDraft(migrateNotes(data));setSelected(0);setStatus('Imported as a draft. Review and save when ready.'); } catch(e) { setStatus(`Import rejected: ${e.message}`); }
  }
  async function uploadImage(e) {
    const file=e.target.files[0],target=imageTarget.current;e.target.value='';if(!file||!target)return;
    if(!folder){setStatus('Connect your app folder before uploading images.');return;}
    setBusy(true);
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw new Error('Choose a JPG, PNG, or WebP image under 10 MB.');
      const bitmap=await createImageBitmap(file);if(bitmap.width*bitmap.height>24000000){bitmap.close();throw new Error('Choose an image smaller than 24 megapixels.');}
      const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='#f7f7f0';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));if(!blob)throw new Error('Could not process that image.');
      const dir=await(await folder.getDirectoryHandle('public')).getDirectoryHandle('images');const name=`upload-${Date.now()}.jpg`;const handle=await dir.getFileHandle(name,{create:true});const stream=await handle.createWritable();await stream.write(blob);await stream.close();
      setDraft(old => { const next=clone(old); const entry=target.group==='profile'?next.profile:next[target.group].find(x=>x.id===target.entryId); if(entry) { if(target.sectionId) { const section=entry.sections.find(x=>x.id===target.sectionId); if(section) section.image=`images/${name}`; } else entry[target.group==='profile'?'portrait':'image']=`images/${name}`; } return next; });setStatus('Image saved locally and added to the draft. Add an image description, then save content.');
    }catch(e){setStatus(`Image not uploaded: ${e.message}`);}finally{setBusy(false);}
  }
  return <div className="editor-shell"><header className="editor-header"><a className="brand" href="#work"><span className="monogram">CG</span><span>Portfolio studio<small>Local content editor</small></span></a><div className="editor-actions"><button onClick={connect} disabled={busy}>{folder?'Change app folder':'Connect app folder'}</button><button className="primary-button" onClick={save} disabled={busy}>Save content</button><button onClick={() => { if(check()){onPreview(clone(draft));location.hash=group==='posts'?'notes':'work';} }}>Preview draft ↗</button></div></header><div className="editor-intro"><h1>Keep the work moving.</h1><p>Edit your content here. Saving changes your local files; pushing to GitHub updates the public site.</p><p className="editor-status" role="status">{status || 'Drafts are kept in this browser. Connect the unzipped gis-portfolio folder to save files directly.'}</p></div><div className="editor-tabs" aria-label="Content sections">{Object.keys(fields).map(value => <button key={value} aria-pressed={group===value} onClick={() => switchGroup(value)}>{value==='profile'?'Profile & contact':value==='events'?'About timeline':value==='posts'?'Blog posts':'Project cards'}</button>)}</div><div className="editor-layout"><aside className="editor-list"><div className="list-heading"><h2>{group==='profile'?'Your profile':`${items.length} entries`}</h2>{group!=='profile'&&<button onClick={add} disabled={items.length>=150}>+ Add</button>}</div>{items.map((entry,i)=><button key={i} onClick={()=>setSelected(i)} aria-pressed={selected===i}><strong>{entry.title||entry.name}</strong>{group!=='profile'&&<small>{entry.published?'Published':'Draft'}{entry.year?` · ${entry.year}`:''}{entry.date?` · ${entry.date}`:''}</small>}</button>)}<div className="editor-help"><strong>{group==='posts'?'Room for the full story.':'Short is useful.'}</strong><p>{group==='posts'?'Build a longer note with sections, screenshots, and captions. Readers can expand each note when they want the details.':'One clear goal. One contribution. One result. Keep the deeper story in a field note.'}</p><p>Years and dates may be blank. Dated timeline entries appear newest first; undated entries appear separately.</p></div></aside><section className="editor-form">{item?<><div className="form-heading"><h2>{group==='profile'?'Profile & contact':item.title}</h2>{group!=='profile'&&<div><button onClick={()=>move(-1)} disabled={selected===0} aria-label="Move entry up">↑</button><button onClick={()=>move(1)} disabled={selected===items.length-1} aria-label="Move entry down">↓</button><button onClick={remove} className="delete-button">Remove</button></div>}</div>{Object.entries(fields[group]).filter(([name])=>group!=='posts'||!['body','image','sections'].includes(name)).map(([name,[label,limit]])=>limit==='boolean'?<label className="checkbox-field" key={name}><input type="checkbox" checked={item[name]} onChange={e=>change(name,e.target.checked)}/>{label}</label>:<label className="text-field" key={name}><span>{label}<small>{item[name].length} / {limit}</small></span>{['headline','intro','about','personal','summary','goal','contribution','result','lesson','body','excerpt'].includes(name)?<textarea value={item[name]} maxLength={limit} rows={name==='body'?10:3} onChange={e=>change(name,e.target.value)}/>:<input value={item[name]} maxLength={limit} onChange={e=>change(name,e.target.value)} type={name==='email'?'email':name==='date'?'date':'text'}/>}</label>)}{group==='posts'&&<NoteSectionsEditor sections={item.sections} onChange={sections=>change('sections',sections)} onUpload={requestImage} busy={busy}/>}
{(group==='profile'||group==='projects')&&<div className="image-upload"><button onClick={()=>requestImage()} disabled={busy}>Upload / replace image</button><p>JPG, PNG, or WebP. Resized to 1600 px and saved as a JPEG.</p>{(item.image||item.portrait)&&<img src={asset(item.image||item.portrait)} alt="Current image preview"/>}</div>}</>:<div className="empty-state">No entries yet. Choose Add to start.</div>}{errors.length>0&&<div className="validation-errors" role="alert"><strong>Fix before saving</strong><ul>{errors.slice(0,10).map((error,i)=><li key={i}>{error}</li>)}</ul></div>}</section></div><div className="editor-bottom"><button onClick={exportJSON}>Export content JSON</button><button onClick={()=>importRef.current.click()}>Import content JSON</button><button onClick={()=>{if(confirm('Discard this browser draft and reload the content file? Unsaved edits will be lost.')){localStorage.removeItem(key);location.reload();}}}>Discard draft & reload file</button><p>Production builds omit this editor and unpublished entries. Files in a public GitHub repository remain visible in the repository.</p></div><input className="sr-only" ref={importRef} type="file" accept="application/json,.json" onChange={importJSON}/><input className="sr-only" ref={imageRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage}/></div>;
}
