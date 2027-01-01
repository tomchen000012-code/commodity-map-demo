"use strict";
// 使用轻量的页面元素替身检查图层和表格联动，无需安装浏览器驱动。
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=fs.readFileSync(require.resolve('./index.html'),'utf8');
const scripts=Array.from(html.matchAll(/<script>\s*([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,2);
assert.equal(scripts[0].trim(),fs.readFileSync(require.resolve('./model.js'),'utf8').trim());
class Element{
 constructor(){this.dataset={};this.style={};this.children=[];this.clientWidth=780;this.parentElement={clientWidth:820};this.innerHTML=''}
 addEventListener(k,fn){this[k]=fn}
 append(...xs){this.children.push(...xs)}
 setAttribute(k,v){this[k]=v}
 querySelector(k){return new Element()}
 showModal(){this.open=true}
 close(){this.open=false}
}
class Option extends Element{constructor(t,v){super();this.textContent=t;this.value=v}}
const els=Object.fromEntries(Array.from(html.matchAll(/\bid="([^"]+)"/g),m=>[m[1],new Element()]))
const document={getElementById:id=>els[id],createElement:()=>new Element(),createTextNode:t=>t,addEventListener(k,v){this[k]=v}}
const ctx=vm.createContext({document,Option,setInterval:fn=>fn,clearInterval:()=>{}})
vm.runInContext(scripts[0],ctx);
vm.runInContext(scripts[1].replace('})();','globalThis.state=()=>({product,year,region,layer,table,exportRows,csv:csv(),timer});})();'),ctx)
const state=ctx.state;
const tab=(id,key)=>els[id].children.find(b=>String(b.dataset.key)===String(key)).click()
const model=ctx.AtlasModel;
assert.equal(state().exportRows.length,15)
assert.ok(els.insight.textContent.includes('13.2%'));
const clickPin=id=>els.pins.click({target:{closest:()=>({dataset:{region:id}})}})
clickPin('I');assert.equal(state().region,'I');
clickPin('I');assert.equal(state().region,'');
els.about.click();assert.ok(els.details.open);els.close.click();assert.ok(!els.details.open)
els.play.click();assert.ok(state().timer);const prior=state().year;state().timer();assert.notEqual(state().year,prior);els.play.click();assert.equal(state().timer,null)
let num=0;
for(const p of model.products)for(const y of model.years){
 tab('products',p.id);tab('years',y)
 const {rows,flows}=model.snapshot(p.id,y);
 for(const id of ['',...rows.map(r=>r.id)]){
  const routes=flows.filter(f=>!id||f.from===id||f.to===id)
  els.region.change({target:{value:id}})
  for(const layer of ['production','consumption','trade']){
   tab('layers',layer)
   assert.equal(state().layer,layer)
   assert.equal(state().year,y);assert.equal(state().product,p.id);assert.equal(state().region,id)
   assert.equal((els.pins.innerHTML.match(/class="pin"/g)||[]).length,10)
   assert.equal((els.connections.innerHTML.match(/class="arc"/g)||[]).length,layer==='trade'?routes.length:0)
   for (const k of ['metrics','ranking','pins','connections','data'])assert.ok(!/NaN|undefined|Infinity/.test(els[k].innerHTML))
   for(const t of ['flows','regions']){
    tab('tables',t)
    const {exportRows,csv}=state()
    assert.equal(exportRows.length,(t==='flows'?routes.length:10)+1)
    assert.equal(csv.trim().split('\r\n').length,exportRows.length)
    assert.ok(exportRows.slice(1).every(r=>r[0]==='虚构示例'&&r[1]==='模拟单位'&&r[2]===p.name&&r[3]===y))
    if(t==='flows')assert.equal(exportRows.slice(1).reduce((n,r)=>n+r[7],0),routes.reduce((n,f)=>n+f.amount,0))
    else assert.equal(exportRows.slice(1).reduce((n,r)=>n+r[10],0),0)
    ++num
   }
  }
 }
}
els.reset.click();assert.equal(state().region,'')
console.log('Map controls and export simulations passed:',num)
