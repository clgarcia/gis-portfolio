import { readFile, readdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const findings=[];
async function scan(dir){
 for(const entry of await readdir(new URL(dir,root),{withFileTypes:true})){
  const path=dir+entry.name;
  if(entry.isDirectory()){if(!['node_modules','dist','.verification','.git','backups'].includes(entry.name))await scan(path+'/');continue;}
  if(!/\.(jsx?|json|svg|html|ya?ml|cmd|css)$/.test(entry.name)||entry.name==='package-lock.json')continue;
  const text=await readFile(new URL(path,root),'utf8');
  const patterns=[['private key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],['GitHub token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/],['AWS access key',/\bAKIA[A-Z0-9]{16}\b/],['hardcoded credential',/(?:api[_-]?key|secret|password|access[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_+/=-]{20,}["']/i]];
  for(const[label,pattern]of patterns)if(pattern.test(text))findings.push(`${path}: possible ${label}`);
  if(path.startsWith('src/')&&/dangerouslySetInnerHTML|\.innerHTML\s*=|\beval\s*\(|new Function\s*\(/.test(text))findings.push(`${path}: unsafe code / HTML execution API`);
 }
}
await scan('');
if(findings.length){console.error(findings.join('\n'));process.exit(1);}
console.log('Source heuristic scan passed: no matched credential patterns or unsafe application execution APIs.');
