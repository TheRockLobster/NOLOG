(function(root){"use strict";
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function fit(w,h,rw,rh){const s=Math.min(w/rw,h/rh);return{w,h,pw:rw*s,ph:rh*s}}
function bounded(v,g){return{zoom:clamp(v.zoom,1,10),x:clamp(v.x,-Math.max(0,(g.pw*v.zoom-g.w)/2),Math.max(0,(g.pw*v.zoom-g.w)/2)),y:clamp(v.y,-Math.max(0,(g.ph*v.zoom-g.h)/2),Math.max(0,(g.ph*v.zoom-g.h)/2))}}
function pinch(v,g,a,b,c,d){const old=Math.hypot(b.x-a.x,b.y-a.y),next=Math.hypot(d.x-c.x,d.y-c.y);if(old<1||next<1)return v;const z=clamp(v.zoom*next/old,1,10),r=z/v.zoom;const ox=(a.x+b.x)/2-g.w/2,oy=(a.y+b.y)/2-g.h/2,nx=(c.x+d.x)/2-g.w/2,ny=(c.y+d.y)/2-g.h/2;return bounded({zoom:z,x:nx-(ox-v.x)*r,y:ny-(oy-v.y)*r},g)}
function pan(v,g,dx,dy){return bounded({zoom:v.zoom,x:v.x+dx,y:v.y+dy},g)}
function zoomAt(v,g,factor,x,y){const z=clamp(v.zoom*factor,1,10),r=z/v.zoom;const ox=x-g.w/2,oy=y-g.h/2;return bounded({zoom:z,x:ox-(ox-v.x)*r,y:oy-(oy-v.y)*r},g)}
const api={fit,bounded,pinch,pan,zoomAt};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LogMapGesture=api;
})(typeof self!=="undefined"?self:this);