import { readFile, access } from 'node:fs/promises';
import { validateContent, safeImage } from '../src/content.js';
import { noteSections } from '../src/notes.js';
const content=JSON.parse(await readFile(new URL('../public/content.json',import.meta.url),'utf8'));
const errors=validateContent(content);
for(const item of [content.profile,...content.projects,...content.posts,...content.posts.flatMap(noteSections)])for(const field of ['image','portrait']){
  if(item[field]&&safeImage(item[field]))try{await access(new URL(`../public/${item[field]}`,import.meta.url));}catch{errors.push(`Missing image: ${item[field]}`);}
}
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`Content validated: ${content.projects.length} projects, ${content.events.length} timeline entries, ${content.posts.length} posts.`);
import { readdir } from 'node:fs/promises';
for(const dir of ['../public/','../public/images/'])for(const file of await readdir(new URL(dir,import.meta.url)))if(file.endsWith('.svg')){
  const svg=await readFile(new URL(dir+file,import.meta.url),'utf8');
  if(/<script\b|\bon\w+\s*=|<foreignObject\b|javascript:|<!ENTITY|<!DOCTYPE|(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|data:)/i.test(svg))throw new Error(`Unsafe SVG content in ${file}`);
}
console.log('SVG active-content scan passed.');
