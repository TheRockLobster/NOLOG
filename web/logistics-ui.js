(function(root){"use strict";
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const COLOR={Operational:"var(--no-green)",Damaged:"var(--no-amber)",Disabled:"var(--no-red)",Destroyed:"var(--no-red)",Unknown:"var(--no-white-dim)"};
const low=b=>finite(b.ammoPercent)&&b.ammoPercent<35;
const needs=b=>b.status==="Damaged"||b.status==="Destroyed"||b.status==="Disabled"||low(b);
const color=b=>b.status==="Operational"&&low(b)?COLOR.Damaged:COLOR[b.status]||COLOR.Unknown;
function cargo(b){const out=[];if(b.damaged>0||b.status==="Destroyed"||b.status==="Disabled")out.push("M12 Jackknife or HLT CEV: repair facilities");if(low(b))out.push("Ammo supply pallet/container or munitions truck");if(finite(b.fuelPercent)&&b.fuelPercent<35)out.push("Fuel supply vehicle: verify compatible cargo");if(!out.length)out.push("No confirmed support requirement");if(!finite(b.ammoPercent))out.push("Ammo stock unknown: check native map");if(!finite(b.fuelPercent))out.push("Fuel quantity unknown; verify before loading");return out}
async function addSteerpoint(b,{fetcher=fetch,confirmReplace=()=>false}={}){
  if(!b||!finite(b.x)||!finite(b.z))return "BASE POSITION UNAVAILABLE";
  const options=await fetcher("/wpt-options",{cache:"no-store"});if(!options.ok)throw Error("NAV unavailable");const state=await options.json();
  const existing=(state.steerPoints||[]).find(p=>Math.abs(p.x-b.x)<2&&Math.abs(p.z-b.z)<2);
  if(existing)return "STEERPOINT ALREADY EXISTS";
  const selected=(state.steerPoints||[]).find(p=>p.id===state.activeSteerPointId);
  if(state.replaceSteerPoint&&!state.activeRouteId&&selected&&!selected.sharedBy&&!confirmReplace())return "WPT REPLACE MODE ON — TURN OFF TO KEEP CURRENT POINT";
  const r=await fetcher("/command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cmd:"wpt.add-steerpoint",wx:b.x,wz:b.z,wname:String(b.name||"BASE").slice(0,64)})});if(!r.ok)throw Error("NAV request rejected");
  for(let i=0;i<3;i++){if(i)await new Promise(res=>setTimeout(res,200)); const o=await fetcher("/wpt-options",{cache:"no-store"});if(!o.ok)continue; const s=await o.json(); if((s.steerPoints||[]).some(p=>Math.abs(p.x-b.x)<2&&Math.abs(p.z-b.z)<2))return s.activeRouteId?"STEERPOINT ADDED · ROUTE PRESERVED":"STEERPOINT ADDED";}
  return "REQUEST SENT · CHECK WPT (NOT YET CONFIRMED)";
}
const api={finite,low,needs,color,cargo,addSteerpoint};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LogisticsUI=api;
})(typeof self!=="undefined"?self:this);