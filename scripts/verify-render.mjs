import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import App from '../.verification/app/App.js';
import Editor, { fresh } from '../.verification/editor/Editor.js';
import { validateContent } from '../src/content.js';
import NoteSectionsEditor from '../.verification/sections/NoteSectionsEditor.js';
const content=JSON.parse(await readFile(new URL('../public/content.json',import.meta.url),'utf8'));
for(const route of ['work','about','notes',`notes/${content.posts[0].id}`,'notes/missing','missing']){
 const html=renderToStaticMarkup(React.createElement(App,{content,route}));
 assert(html.includes('Main navigation'));assert(html.includes(content.profile.name));
 if(route==='work'){assert.equal((html.match(/class="project-card/g)||[]).length,6);assert.equal((html.match(/class="image-dialog/g)||[]).length,6);assert(!html.includes('Edit content'));}
 if(route==='about'){assert(html.includes('2017'));assert(!html.includes('Add service dates'));}
 if(route==='notes'){assert.equal((html.match(/class="note-entry/g)||[]).length,2);assert.equal((html.match(/<details/g)||[]).length,2);assert.equal((html.match(/<summary/g)||[]).length,2);assert(!html.includes('class="note-card'));assert(html.includes('note-screenshot'));assert(html.includes('Expand all'));assert(!html.includes('My next GIS experiment'));}
 console.log(`Rendered ${route}: ${html.length.toLocaleString()} characters; structure checks passed.`);
}
const unsafe=structuredClone(content);unsafe.posts[0].sections[0].text='<script>alert("xss")</script>';unsafe.posts[0].sections[0].heading='<img onerror=alert(1)>';unsafe.posts[0].sections[1].caption='<script>caption()</script>';
const html=renderToStaticMarkup(React.createElement(App,{content:unsafe,route:`notes/${unsafe.posts[0].id}`}));
assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>'));
const newPost=fresh('posts');assert.deepEqual(newPost.sections,[]);assert.equal(newPost.body,'');assert.equal(newPost.image,'');const withNewPost=structuredClone(content);withNewPost.posts.push(newPost);assert.deepEqual(validateContent(withNewPost),[]);
const sections=renderToStaticMarkup(React.createElement(NoteSectionsEditor,{sections:content.posts[0].sections,onChange:()=>{},onUpload:()=>{},busy:false}));
assert(sections.includes('Add text section'));assert(sections.includes('Add screenshot'));assert(sections.includes('Image description'));assert(sections.includes('Visible caption'));assert(sections.includes('Move section'));
const linked=renderToStaticMarkup(React.createElement(App,{content,route:`notes/${content.posts[0].id}`}));assert(linked.includes('<details open'));
const editor=renderToStaticMarkup(React.createElement(Editor,{content,onPreview:()=>{}}));
assert(editor.includes('Connect app folder'));assert(editor.includes('Publish this project'));assert(editor.includes('Upload / replace image'));assert(editor.includes('Export content JSON'));
console.log('Editor render and React HTML escaping checks passed. This does not replace interactive browser testing.');
