const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const G=require("./web/map-gesture.js"),U=require("./web/logistics-ui.js");
const geom=G.fit(800,600,1200,1200);assert.deepEqual(geom,{w:800,h:600,pw:600,ph:600});
let v=G.pinch({zoom:1,x:0,y:0},geom,{x:300,y:300},{x:500,y:300},{x:200,y:300},{x:600,y:300});assert.equal(v.zoom,2);
v=G.pan(v,geom,200,100);assert.equal(v.x,200);assert.equal(v.y,100);
v=G.pan(v,geom,999,999);assert.equal(v.x,200);assert.equal(v.y,300);
v=G.zoomAt(v,geom,0.01,400,300);assert.deepEqual(v,{zoom:1,x:0,y:0});
const p=G.fit(420,900,1200,1200);assert.equal(p.pw,420);assert.equal(p.ph,420);
let far=G.pinch({zoom:1,x:0,y:0},p,{x:100,y:200},{x:300,y:200},{x:50,y:250},{x:350,y:250});
assert.equal(far.zoom,1.5); assert.ok(Number.isFinite(far.y));
class El{constructor(){this.children=[];this.style={setProperty(){}};this.classList={toggle(){}};this.events={};this.attrs={};this.dataset={};this.hidden=false;this.clientWidth=800;this.clientHeight=600;this.inner="";}get textContent(){return this.inner+this.children.map(c=>c.textContent).join("")}set textContent(v){this.inner=String(v)}append(...els){for(const e of els){e.parent=this;this.children.push(e)}}replaceChildren(...els){this.children=[];this.append(...els)}remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}addEventListener(k,fn){this.events[k]=fn}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}setPointerCapture(){}getBoundingClientRect(){return{left:0,top:0}}closest(){return this.dataset.id?this:null}}
const ids={};for(const id of ["mapwrap","mapplane","terrain","markers","empty","selected","status"])ids[id]=new El();
const parent={},handlers={},timers=[],loc={origin:"http://local"};let now=1000;
const ctx={LogisticsUI:U,LogMapGesture:G,document:{getElementById:id=>ids[id],createElement:()=>new El()},window:{addEventListener:(k,fn)=>handlers[k]=fn},location:loc,parent,setInterval:fn=>timers.push(fn),Date:{now:()=>now},console};
vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"web/page.js"),"utf8"),ctx);
function msg(m,source=parent,origin=loc.origin){handlers.message({origin,source,data:{mfd:true,...m}})}
const base=(id,status,ammoPct)=>({id,name:id,x:0,z:0,status,total:3,working:status==="Destroyed"?0:2,damaged:status==="Destroyed"?3:1,hangars:[{type:"HPAD",working:1,total:2}],repair:[],ammoPercent:ammoPct,ammoSources:ammoPct==null?0:1,fuelPercent:null,refuelServices:1});
const snapshot={ready:true,map:{name:"Fixture",width:1000,height:1000,reachWidth:1200,reachHeight:1200},sampledAt:1000,mission:"Fixture",bases:[base("Full","Operational",100),base("Low","Operational",20),base("Dead","Destroyed",null)]};
msg({type:"ext",data:snapshot},{});assert.equal(ids.markers.children.length,0);
msg({type:"ext",data:snapshot});assert.equal(ids.markers.children.length,3);assert.equal(ids.selected.hidden,true);
msg({action:"log-needs"});assert.equal(ids.markers.children.length,2);
const dead=ids.markers.children.find(e=>e.dataset.id==="Dead"),emptyTarget=new El();
function pointer(k,id,x,y,target=emptyTarget){ids.mapwrap.events[k]({pointerId:id,clientX:x,clientY:y,button:0,pointerType:"touch",target})}
pointer("pointerdown",1,100,100,dead);pointer("pointerup",1,100,100,dead);assert.equal(ids.selected.hidden,false);assert.match(ids.selected.textContent,/Dead/);
msg({action:"log-cargo"});assert.match(ids.selected.textContent,/SUGGESTED CARGO/);msg({action:"log-info"});assert.equal(ids.selected.hidden,true);
msg({action:"log-needs"});assert.equal(ids.markers.children.length,3);
const old=ids.mapplane.style.transform;
pointer("pointerdown",1,300,300);pointer("pointerdown",2,500,300);pointer("pointermove",1,200,300);pointer("pointermove",2,600,300);pointer("pointerup",1,200,300);pointer("pointerup",2,600,300);assert.notEqual(ids.mapplane.style.transform,old);assert.match(ids.mapplane.style.transform,/scale\(2\)/);assert.equal(ids.selected.hidden,true);
msg({action:"log-fit"});assert.match(ids.mapplane.style.transform,/scale\(1\)/);
msg({type:"ext",data:{...snapshot,sampledAt:2000,bases:[base("Full","Operational",100)]}});assert.equal(ids.markers.children.length,1);
now+=8000;timers[0]();assert.equal(ids.markers.children.length,0);assert.match(ids.status.textContent,/STALE/);
msg({type:"ext",data:{...snapshot,sampledAt:2000}});assert.equal(ids.markers.children.length,0);
console.log("PASS: portrait/landscape fit, anchored pinch, bounded pan and zoom, bezel actions, base selection, no tap after pinch, reset, stale/mission handling, foreign source rejection");