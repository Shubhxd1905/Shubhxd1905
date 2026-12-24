import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const dir=new URL('./cards/',import.meta.url);
const files=(await readdir(dir)).filter(f=>f.endsWith('.svg'));
assert(files.length>0,'No SVGs found');
for(const file of files){
  const svg=await readFile(new URL(file,dir),'utf8');
  const metadata=await sharp(Buffer.from(svg)).metadata();
  assert(metadata.width>0&&metadata.height>0,file+' invalid SVG dimensions');
  assert(svg.includes('@font-face')&&svg.includes('data:font/woff2;base64,'),file+' missing font');
  assert(svg.includes('prefers-reduced-motion'),file+' missing reduced motion');
  assert(!/<(?:script|foreignObject|image)\b/i.test(svg),file+' contains external content');
  const stack=[];
  for(const m of svg.matchAll(/<([^>]+)>/g)){
    const tag=m[1];
    if(tag.startsWith('/')) assert.equal(stack.pop(),tag.slice(1),file+' mismatched tag');
    else if(!tag.endsWith('/')) stack.push(tag.split(/[\s/]/)[0]);
  }
  assert.equal(stack.length,0,file+' unclosed tags');
  const partner=file.endsWith('-light.svg')?file.replace('-light.svg','-dark.svg'):file.replace('-dark.svg','-light.svg');
  assert(files.includes(partner),file+' missing theme pair');
}
console.log('Checked '+files.length+' SVGs.');
