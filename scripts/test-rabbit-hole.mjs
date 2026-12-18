import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const r=JSON.parse(readFileSync(new URL('rabbit-hole-registry.json',root),'utf8'));
const html=readFileSync(new URL('academy.html',root),'utf8');
const section=html.split('<section id="rabbit-hole"')[1].split('</section><h2>Introduction Series')[0];
assert.equal(r.schemaVersion,1);
assert.equal(new Set(r.items.map(i=>i.id)).size,r.items.length);
assert.equal(r.items.length,14);
assert.equal(r.items.filter(i=>i.status==='official-viewing').length,4);
assert.equal(r.items.filter(i=>i.status==='rights-review').length,10);
for(const i of r.items){
 assert.ok(r.topics.some(t=>t.id===i.topic));
 const row=section.match(new RegExp('<li data-rabbit-id="'+i.id+'">[\\s\\S]*?</li>'))?.[0];
 assert.ok(row,i.id);
 if(i.status==='rights-review'){assert.equal(i.officialUrl,null);assert.ok(!row.includes('href='));}
 else {assert.ok(['zeitgeistmovie.com','www.thevenusproject.com'].includes(new URL(i.officialUrl).hostname));assert.ok(row.includes('href="'+i.officialUrl+'"'));}
}
assert.ok(!section.includes('drive.google.com/file/'));
assert.ok(html.includes("portal.classList.contains('hidden')"));
assert.ok(html.includes('academy.js?v=20261217-yodabuntu'));
console.log('Rabbit Hole registry contract passed');
