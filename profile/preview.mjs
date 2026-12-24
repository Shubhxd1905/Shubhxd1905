import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';

const base=new URL('./',import.meta.url);
const config=JSON.parse(await readFile(new URL('config.json',base),'utf8'));
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function img(name,mode,width='100%',alt=name){
  return '<img src="/cards/'+name+'-'+mode+'.svg" alt="'+esc(alt)+'" style="width:'+width+'">';
}
function panel(mode){
  const full=n=>img(n,mode);
  const pairs=(names)=>'<div class="pair">'+names.map(n=>{
    const project=n.startsWith('project-')?config.projects[Number(n.slice(8))-1]:null;
    const image=img(n,mode);
    return project?.url&&/^(https?:|mailto:)/i.test(project.url)?'<a href="'+esc(project.url)+'">'+image+'</a>':image;
  }).join('')+'</div>';
  return '<section class="'+mode+'"><h2>'+mode+' theme</h2>'+full('header')+full('about')+full('stack')+
    pairs(['stats','languages'])+full('streak')+full('projects')+
    Array.from({length:Math.ceil(Math.min(4,config.projects.length)/2)},(_,i)=>pairs(
      Array.from({length:Math.min(2,config.projects.length-i*2)},(_,j)=>'project-'+(i*2+j+1)))).join('')+
    '<div class="links">'+config.links.slice(0,4).map((v,i)=> {
      const image=img('link-'+(i+1),mode);
      return v.url&&/^(https?:|mailto:)/i.test(v.url)?'<a href="'+esc(v.url)+'">'+image+'</a>':image;
    }).join('')+'</div>'+full('footer')+'</section>';
}
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>Profile card preview</title><style>*{box-sizing:border-box}body{margin:0;background:#ddd;font:16px system-ui;color:#242424}header,section{max-width:1012px;margin:20px auto;padding:16px}header{padding-bottom:0}h1,h2{margin:0 0 14px}section{border-radius:12px}.light{background:#fff;color:#1e0b0c}.dark{background:#0d1117;color:#fbf3ec}img{display:block;max-width:100%;height:auto;margin:0 0 12px}.pair,.links{display:grid;gap:2%;grid-template-columns:repeat(2,minmax(0,1fr))}.links{grid-template-columns:repeat(4,minmax(0,1fr))}a{min-width:0}nav a{color:inherit;margin-right:16px}@media(max-width:600px){section,header{margin:8px;padding:8px}.links{gap:1%}}</style>'+
  '<header><h1>Profile card preview</h1><nav><a href="#light">Light</a><a href="#dark">Dark</a></nav></header>'+
  panel('light').replace('<section class="light">','<section id="light" class="light">')+
  panel('dark').replace('<section class="dark">','<section id="dark" class="dark">')+'</html>';
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(html);return;}
  if(!/^\/cards\/[a-z0-9-]+\.svg$/.test(path)){res.writeHead(404);res.end();return;}
  try{const bytes=await readFile(new URL(path.slice(1),base));res.writeHead(200,{'content-type':'image/svg+xml'});res.end(bytes);}
  catch{res.writeHead(404);res.end();}
}).listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port));
