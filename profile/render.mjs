import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';

const base = new URL('./', import.meta.url);
const config = JSON.parse(await readFile(new URL('config.json', base), 'utf8'));
let data, sample = false;
try { data = JSON.parse(await readFile(new URL('data/github.json', base), 'utf8')); }
catch {
  sample = true;
  // Deliberately illustrative values, always marked on the affected cards.
  const end = new Date(); end.setUTCHours(0,0,0,0);
  const days = Array.from({length:365}, (_, i) => {
    const d = new Date(end); d.setUTCDate(d.getUTCDate() - 364 + i);
    const n = createHash('sha256').update(d.toISOString()).digest()[0];
    return {date:d.toISOString().slice(0,10), contributionCount:n < 62 ? 0 : n % 7};
  });
  data = {commits:320,pullRequests:24,issues:12,stars:18,repos:9,followers:0,
    languages:{TypeScript:47,JavaScript:28,Python:15,CSS:7,HTML:3},days,
    totalContributions:days.reduce((a,d)=>a+d.contributionCount,0)};
}
const font = await readFile(new URL('../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2',base));
const palette = {
  light:{bg:'#FBF3EC',border:'#EAD3CC',text:'#1E0B0C',muted:'#7A5E5A',sq:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],face:['#60080C','#8B0B10','#B30D15','#E1141A','#F08A80','#F7C6BF','#F1E2DD']},
  dark:{bg:'#140A0B',border:'#2E1A1C',text:'#FBF3EC',muted:'#A98F8B',sq:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'],face:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E','#F08A80','#F7C6BF']}
};
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;");
const hash = s => createHash('sha256').update(String(s)).digest('hex');
const num = n => Number(n).toLocaleString('en-US');
const iconMap = {'Node.js':'siNodedotjs','HTML5':'siHtml5','CSS3':'siCss','GitHub':'siGithub','LinkedIn':'siLinkedin','Email':null,'Instagram':'siInstagram','JavaScript':'siJavascript','TypeScript':'siTypescript','React':'siReact','Python':'siPython','Docker':'siDocker'};
function logo(name,x,y,size,color) {
  const key = iconMap[name] ?? ('si' + String(name).replace(/[^a-z0-9]/gi,''));
  const icon = icons[key];
  if (icon?.path) return '<path fill="'+color+'" transform="translate('+x+' '+y+') scale('+size/24+')" d="'+icon.path+'"/>';
  const shapes = {
    Email: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
    LinkedIn: '<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M7 10v8m0-12v1m5 11v-8m0 3c0-4 6-4 6 0v5"/>',
    PostgreSQL: '<path d="M6 15c-4-2-4-9 0-11 3-2 5 0 6 1 2-2 7-2 8 2 2 5-1 8-5 9l-1 4c-1 2-4 2-4-1v-5c-2 3-4 3-4 1zM8 8h1m6 0h1"/>'
  };
  const shape = shapes[name] ?? '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/>';
  return '<g transform="translate('+x+' '+y+') scale('+size/24+')" fill="none" stroke="'+color+'" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+shape+'</g>';
}
// Crop the supplied portrait to the face before sampling its luminance.
let portrait;
try {
  const file = new URL(config.photo,base);
  const path = fileURLToPath(file);
  const meta = await sharp(path).metadata();
  const w = meta.width, h = meta.height;
  const crop = config.photoCrop ?? {left:0.22,top:0.07,size:0.56};
  const left = Math.floor(w*crop.left), top = Math.floor(h*crop.top);
  const side = Math.floor(Math.min(w*crop.size,w-left,h-top));
  portrait = await sharp(path).extract({left,top,width:side,height:side}).resize(40,40).removeAlpha().raw().toBuffer();
} catch (e) { console.warn('Portrait unavailable; using a pixel placeholder:', e.message); }

const glyphs = {
 A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',
 C:'01111 10000 10000 10000 10000 10000 01111',D:'11110 10001 10001 10001 10001 10001 11110',
 E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',
 G:'01111 10000 10000 10111 10001 10001 01111',H:'10001 10001 10001 11111 10001 10001 10001',
 I:'11111 00100 00100 00100 00100 00100 11111',J:'00111 00010 00010 00010 10010 10010 01100',
 K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',
 M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',
 O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',
 Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',
 S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',
 U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',
 W:'10001 10001 10001 10101 10101 11011 10001',X:'10001 10001 01010 00100 01010 10001 10001',
 Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111',
 ' ':'00000 00000 00000 00000 00000 00000 00000'
};
const out = new URL('cards/',base);
await mkdir(out,{recursive:true});
const cards = [];
async function card(name,w,h,draw) {
  cards.push(name);
  for (const [mode,p] of Object.entries(palette)) {
    const chars = new Set();
    const label = (x,y,s,size=22,color=p.text,extra='') => {
      for (const c of String(s)) chars.add(c);
      return '<text class="reveal" style="--d:'+(0.12+Math.min(1,y/h)*0.55).toFixed(2)+'s" x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" '+extra+'>'+esc(s)+'</text>';
    };
    const square = (x,y,s,color,delay=0,cls='pop') =>
      '<rect x="'+x+'" y="'+y+'" width="'+s+'" height="'+s+'" rx="'+Math.max(1,s*.17)+'" fill="'+color+'" class="'+cls+'" style="--d:'+delay.toFixed(2)+'s"/>';
    const heading = (s) => label(32,47,s.toUpperCase(),20,p.muted,'letter-spacing="2"');
    const badge = () => sample ? label(w-34,46,'Sample data',15,p.muted,'text-anchor="end"') : '';
    const body = draw({p,label,square,heading,badge,w,h});
    const subset = await subsetFont(font,Array.from(chars).join(''),{targetFormat:'woff2'});
    const css = '@font-face{font-family:JB;src:url(data:font/woff2;base64,'+subset.toString('base64')+') format("woff2")}'+
      'text{font-family:JB,monospace}.pop,.flip,.drop,.namebit,.day,.bar,.sweep{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-delay:var(--d,0s);animation-iteration-count:infinite;animation-fill-mode:both}'+
      '.pop{animation-name:pop}.flip{animation-name:flip}.drop{animation-name:drop}.namebit{animation-name:pop}.day{animation-name:pop}.bar{animation-name:pop}.sweep{animation-name:sweep;opacity:0}'+
      '.reveal,.trace{animation-duration:12s;animation-delay:var(--d,0s);animation-iteration-count:infinite;animation-fill-mode:both}.reveal{animation-name:reveal}.trace{animation-name:trace}'+
      '@keyframes reveal{0%,85%,100%{opacity:0}5%,79%{opacity:1}}'+
      '@keyframes trace{0%,85%,100%{stroke-dashoffset:400}30%,79%{stroke-dashoffset:0}}'+
      '@keyframes pop{0%,85%,100%{opacity:0;transform:scale(.45)}5%,76%{opacity:1;transform:scale(1)}80%{opacity:1;transform:scale(1)}}'+
      '@keyframes flip{0%,85%,100%{opacity:0;transform:scaleY(0)}6%,79%{opacity:1;transform:scaleY(1)}}'+
      '@keyframes drop{0%,85%,100%{opacity:0;transform:translateY(-25px)}6%,79%{opacity:1;transform:translateY(0)}}'+
      '@keyframes sweep{0%,20%{opacity:0;transform:translateX(-110%)}24%{opacity:.65}40%{opacity:0;transform:translateX(110%)}100%{opacity:0;transform:translateX(110%)}}'+
      '@media(prefers-reduced-motion:reduce){.pop,.flip,.drop,.namebit,.day,.bar,.sweep,.reveal,.trace{animation:none!important;opacity:1;transform:none}.sweep{opacity:0}}';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(name)+'">'+
      '<style>'+css+'</style><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="20" fill="'+p.bg+'" stroke="'+p.border+'" stroke-width="2"/>'+body+'</svg>';
    await writeFile(new URL(name+'-'+mode+'.svg',out),svg);
  }
}
await card('header',1280,420,({p,label,square})=>{
  let s='';
  for(let y=0;y<40;y++) for(let x=0;x<40;x++){
    const i=(y*40+x)*3;
    const lum=portrait ? (portrait[i]*.2126+portrait[i+1]*.7152+portrait[i+2]*.0722) : 100;
    const halfWidth = y < 3 ? 5+y*3 : y < 12 ? 12+(y-3)*.35 : y < 28 ? 13.5 : Math.max(0,13.5-(y-28)*.92);
    const inside = Math.abs(x-20) < halfWidth;
    const color=inside ? p.face[Math.min(6,Math.floor(lum/256*7))] : p.sq[0];
    s+=square(64+x*7.8,54+y*7.8,6.5,color,(x+y)*.014);
  }
  for(let y=0;y<13;y++) for(let x=0;x<57;x++){
    const n=parseInt(hash(x+','+y).slice(0,2),16);
    s+='<rect x="'+(430+x*14.2)+'" y="'+(48+y*14.2)+'" width="11" height="11" rx="2" fill="'+p.sq[n<170?0:1]+'"/>';
  }
  const word=config.name.toUpperCase();
  const step=Math.min(14.2,790/(word.length*6));
  let mask='';
  for(let k=0;k<word.length;k++) (glyphs[word[k]]??glyphs[' ']).split(' ').forEach((row,y)=>{
    [...row].forEach((v,x)=>{
      if(v==='1') {
        const xx=430+(k*6+x)*step, yy=48+(2+y)*step;
        s+=square(xx,yy,step*11/14.2,p.sq[3],1.2+(k*5+x)*.045,'namebit');
        mask+='<rect x="'+xx+'" y="'+yy+'" width="'+(step*11/14.2)+'" height="'+(step*11/14.2)+'" rx="2"/>';
      }
    });
  });
  const nameWidth=word.length*6*step;
  s+='<defs><clipPath id="name-mask">'+mask+'</clipPath><linearGradient id="shine"><stop stop-color="'+p.sq[1]+'" stop-opacity="0"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset="1" stop-color="'+p.sq[1]+'" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#name-mask)"><rect class="sweep" x="430" y="'+(48+2*step)+'" width="'+nameWidth+'" height="'+(7*step)+'" fill="url(#shine)" style="--d:0s"/></g>';
  s+=label(430,294,config.role,25)+label(430,337,config.location,19,p.muted);
  s+=label(64,393,'@'+config.username,17,p.muted);
  return s;
});
await card('about',1280,Math.max(310,105+Math.min(6,config.about.length)*55),({p,label,square,heading})=>{
  let s=heading('About / git log');
  s+='<path class="trace" d="M58 83 V'+(93+Math.max(0,config.about.slice(0,6).length-1)*55)+'" stroke="'+p.sq[3]+'" stroke-width="3" stroke-dasharray="400" fill="none"/>';
  config.about.slice(0,6).forEach((a,i)=>{
    const y=93+i*55;
    s+=square(49,y-10,18,p.sq[3],i*.25);
    s+='<g class="reveal" style="--d:'+(i*.3).toFixed(2)+'s">';
    s+=label(86,y+5,hash(a.message).slice(0,7),21,p.sq[3]);
    s+=label(220,y+5,a.message+(i===0?'  (HEAD -> main)':''),22);
    s+=label(1238,y+5,a.date,18,p.muted,'text-anchor="end"')+'</g>';
  });
  return s;
});
await card('stack',1280,Math.max(218,78+Math.ceil(config.stack.slice(0,16).length/8)*136),({p,label,square,heading})=>{
  let s=heading('Stack / tools');
  config.stack.slice(0,16).forEach((name,i)=>{
    const x=40+(i%8)*152,y=70+Math.floor(i/8)*136;
    s+='<g class="flip" style="--d:'+(i*.09).toFixed(2)+'s"><rect x="'+x+'" y="'+y+'" width="120" height="120" rx="12" fill="'+p.sq[0]+'" stroke="'+p.border+'"/>';
    s+=logo(name,x+40,y+15,40,p.sq[3])+label(x+60,y+91,name,17,p.text,'text-anchor="middle"')+'</g>';
  });
  return s;
});
await card('stats',630,350,({p,label,square,heading,badge})=>{
  let s=heading('Activity / year')+badge();
  const values=[['Commits',data.commits],['PRs',data.pullRequests],['Issues',data.issues],['Stars',data.stars],['Repos',data.repos]];
  const max=Math.max(1,...values.map(v=>Math.log1p(v[1])));
  values.forEach(([name,value],i)=>{
    const x=47+i*116, blocks=value===0?0:Math.max(1,Math.round(Math.log1p(value)/max*8));
    for(let j=0;j<blocks;j++) s+=square(x+20,270-(j+1)*22,19,p.sq[1+Math.min(3,Math.floor(j/2))],i*.13+j*.09,'drop');
    s+=label(x+30,260-blocks*22,num(value),20,p.text,'text-anchor="middle"');
    s+=label(x+30,310,name,16,p.muted,'text-anchor="middle"');
  });
  return s;
});
await card('languages',630,350,({p,label,square,heading,badge})=>{
  let s=heading('Languages / bytes')+badge();
  let entries=Object.entries(data.languages).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  if(entries.length>7) entries=[...entries.slice(0,6),['Other',entries.slice(6).reduce((a,[,v])=>a+v,0)]];
  const total=entries.reduce((a,[,v])=>a+v,0);
  const shares=entries.map(([name,v])=>({name,n:total?v/total*100:0}));
  const counts=shares.map(v=>Math.floor(v.n));
  let left=100-counts.reduce((a,b)=>a+b,0);
  const order=shares.map((v,i)=>i).sort((a,b)=>(shares[b].n-counts[b])-(shares[a].n-counts[a]));
  for(let i=0;left>0&&order.length;i++,left--) counts[order[i%order.length]]++;
  const colors=[p.sq[3],p.sq[2],p.sq[4],p.sq[1],p.muted];
  const cells=counts.flatMap((n,i)=>Array(n).fill(colors[i%colors.length]));
  for(let i=0;i<100;i++) s+=square(32+(i%10)*25,70+Math.floor(i/10)*25,21,cells[i]??p.sq[0],i*.016,'day');
  if(!shares.length) s+=label(310,100,'No language data',17,p.muted);
  shares.slice(0,7).forEach((v,i)=>{
    const y=90+i*34;
    s+=square(307,y-14,15,colors[i%colors.length],i*.12);
    s+=label(332,y,v.name.length>19?v.name.slice(0,18)+'…':v.name,17);
    s+=label(596,y,counts[i]+'%',17,p.muted,'text-anchor="end"');
  });
  return s;
});
const days=[...data.days].sort((a,b)=>a.date.localeCompare(b.date));
let bestStart=0,best=0,run=0,runStart=0;
days.forEach((d,i)=>{
  const adjacent=i>0 && Date.parse(d.date)-Date.parse(days[i-1].date)===86400000;
  if(!d.contributionCount) {run=0;return;}
  if(!run||!adjacent) {run=0;runStart=i;}
  run++;
  if(run>best) {best=run;bestStart=runStart;}
});
let current=0;
const today=new Date().toISOString().slice(0,10);
let last=days.length-1;
if(days[last]?.date===today && !days[last].contributionCount) last--;
const yesterday=new Date(); yesterday.setUTCDate(yesterday.getUTCDate()-1);
if(days[last] && ![today,yesterday.toISOString().slice(0,10)].includes(days[last].date)) last=-1;
for(let i=last;i>=0 && days[i].contributionCount;i--){
  if(i<last && Date.parse(days[i+1].date)-Date.parse(days[i].date)!==86400000) break;
  current++;
}
await card('streak',1280,300,({p,label,square,heading,badge})=>{
  let s=heading('Contribution calendar / 365 days')+badge();
  const offset=days.length?new Date(days[0].date+'T00:00:00Z').getUTCDay():0;
  const cols=Math.ceil((days.length+offset)/7), step=Math.min(15,822/Math.max(1,cols));
  days.forEach((d,i)=>{
    const pos=i+offset, x=32+Math.floor(pos/7)*step,y=83+(pos%7)*step;
    const level=d.contributionCount===0?0:d.contributionCount<3?1:d.contributionCount<6?2:d.contributionCount<10?3:4;
    s+=square(x,y,step-2,p.sq[level],0,'');
    if(i>=bestStart&&i<bestStart+best) s+=square(x,y,step-2,p.sq[3],1+i%Math.max(1,best)*.035,'day');
  });
  s+=label(32,230,'Longest streak highlighted',16,p.muted);
  const stats=[['Contributions',num(data.totalContributions)],['Current streak',current+' days'],['Longest streak',best+' days']];
  stats.forEach(([a,b],i)=>{
    s+=label(900,83+i*57,a,16,p.muted)+label(1238,83+i*57,b,21,p.text,'text-anchor="end"');
  });
  if(current) s+=label(900,247,'Current: '+days[last-current+1].date+' to '+days[last].date,14,p.muted);
  if(best) s+=label(900,271,'Longest: '+days[bestStart].date+' to '+days[bestStart+best-1].date,14,p.muted);
  return s;
});
await card('projects',1280,90,({heading})=>heading('Selected projects'));
for(let i=0;i<Math.min(4,config.projects.length);i++){
  const project=config.projects[i];
  await card('project-'+(i+1),630,230,({p,label,square})=>{
    let s=label(32,49,project.name,26);
    const words=project.description.split(/\s+/), lines=[];
    let line='';
    for(const word of words){if((line+' '+word).trim().length>43&&line){lines.push(line);line=word;}else line=(line+' '+word).trim();}
    if(line) lines.push(line);
    lines.slice(0,2).forEach((l,j)=>s+=label(32,88+j*25,l,18,p.muted));
    if(project.language){s+=square(32,149,13,p.sq[3]);s+=label(55,161,project.language,16,p.text);}
    let x=32;
    project.tags.slice(0,3).forEach((tag,j)=>{
      const width=tag.length*10+22;
      s+='<g class="flip" style="--d:'+(.4+j*.18)+'s"><rect x="'+x+'" y="183" width="'+width+'" height="29" rx="7" fill="'+p.sq[0]+'" stroke="'+p.border+'"/>'+label(x+11,203,tag,15,p.muted)+'</g>';
      x+=width+9;
    });
    return s;
  });
}
for(let i=0;i<Math.min(4,config.links.length);i++){
  const link=config.links[i];
  await card('link-'+(i+1),300,105,({p,label,square})=>{
    let s='<g class="flip" style="--d:0.2s">'+logo(link.name,25,33,35,p.sq[3])+label(75,57,link.name,21)+'</g>';
    if(!link.url) s+=label(75,82,'Not configured',13,p.muted);
    return s;
  });
}
await card('footer',1280,160,({p,label,square})=>{
  let s=label(32,48,'git push origin main',24);
  for(let i=0;i<60;i++) s+=square(32+i*20,72,16,p.sq[3],i*.025,'bar');
  return s+label(32,132,'Everything up-to-date',18,p.muted);
});
function picture(name,alt,width){
  return '<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/'+name+'-dark.svg"><img alt="'+esc(alt)+'" src="./profile/cards/'+name+'-light.svg" width="'+width+'"></picture>';
}
function linked(name,alt,width,url){
  const pic=picture(name,alt,width);
  return url&&/^(https?:|mailto:)/i.test(url)?'<a href="'+esc(url)+'">'+pic+'</a>':pic;
}
const rows=[
  picture('header',config.name+' profile header','100%'),
  picture('about','About, presented as a Git log','100%'),
  picture('stack','Technology stack','100%'),
  picture('stats','GitHub activity statistics','49%')+' '+picture('languages','Language distribution','49%'),
  picture('streak','Year of contributions and streaks','100%'),
  picture('projects','Selected projects','100%')
];
for(let i=0;i<config.projects.length&&i<4;i+=2){
  rows.push(config.projects.slice(i,i+2).map((v,j)=>linked('project-'+(i+j+1),v.name+' project', '49%',v.url)).join(' '));
}
rows.push(config.links.slice(0,4).map((v,i)=>linked('link-'+(i+1),v.name,'23%',v.url)).join(' '));
rows.push(picture('footer','Git push complete','100%'));
await writeFile(new URL('../README.md',base),'<!-- Generated by profile/render.mjs. Edit profile/config.json instead. -->\n\n'+rows.join('\n\n')+'\n');
console.log('Rendered '+cards.length+' cards in both themes and README.md');
