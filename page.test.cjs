const assert = require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
class El {
  constructor(){this.children=[];this.style={setProperty() {}};this.attrs={};this.inner="";this.events={};this.clientWidth=600;this.clientHeight=400;}
  set textContent(v){this.inner=String(v)} get textContent(){return this.inner+this.children.map(c=>c.textContent).join("")}
  replaceChildren(...children){this.children=children;} append(...children){this.children.push(...children);}
  setAttribute(k,v){this.attrs[k]=v;} addEventListener(k,fn){this.events[k]=fn;}
  closest(){return null;} setPointerCapture(){}
}
const ids={}; for(const id of ["signal","all","needs","zoomIn","zoomOut","reset","mapwrap","mapplane","terrain","markers","maphint","selected","list"]) ids[id]=new El();
const parent={}, handlers={}, timers=[], loc={origin:"http://local"};
let now=1000;
const ctx={document:{getElementById:id=>ids[id],createElement:()=>new El()},window:{addEventListener:(k,fn)=>handlers[k]=fn},location:loc,parent,setInterval:fn=>timers.push(fn),Date:{now:()=>now},console};
ctx.LogisticsUI=require("./web/logistics-ui.js"); vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"web/page.js"),"utf8"),ctx);
function send(data,source=parent,origin=loc.origin){handlers.message({origin,source,data:{mfd:true,type:"ext",data}})}
const base=(id,status,pct)=>({id,name:id,x:0,z:0,status,total:3,working:status==="Destroyed"?0:2,damaged:status==="Destroyed"?3:1,hangars:[{type:"HPAD",working:1,total:2}],repair:[],ammoPercent:pct,ammoSources:pct==null?0:1,fuelPercent:null,refuelServices:1});
const snapshot={ready:true,sampledAt:1000,mission:"Fixture",map:{name:"Fixture",width:1000,height:1000,reachWidth:1200,reachHeight:1200},bases:[base("Full","Operational",100),base("Low","Operational",20),base("Dead","Destroyed",null)]};
assert.match(ids.signal.textContent,/WAITING/);
send(snapshot,{});assert.match(ids.signal.textContent,/WAITING/);
send(snapshot);assert.equal(ids.list.children.length,3);assert.equal(ids.markers.children.length,3);assert.match(ids.selected.textContent,/Dead/);assert.match(ids.selected.textContent,/Ammo: Unknown/);
ids.needs.onclick();assert.equal(ids.list.children.length,2);assert.equal(ids.markers.children.length,2);
ids.list.children[1].events.click();assert.match(ids.selected.textContent,/Low/);assert.match(ids.selected.textContent,/Ammo: 20%/);
ids.all.onclick();assert.equal(ids.list.children.length,3);
send({...snapshot,bases:[base("Full","Operational",100)]});assert.equal(ids.list.children.length,1);assert.match(ids.selected.textContent,/Full/);
send({ready:false,reason:"Waiting for a mission",bases:[]});assert.equal(ids.markers.children.length,0);assert.match(ids.signal.textContent,/Waiting for a mission/);
send(snapshot);now+=8000;timers[0]();assert.equal(ids.list.children.length,0);assert.match(ids.signal.textContent,/STALE/);
console.log("PASS: friendly data fixture rendering, unknown quantities, status sort, support filter, map markers, selection, mission clear, stale frame, and foreign source rejection");