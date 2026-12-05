import React,{useMemo,useState} from 'react';
import {livingGraph,type LivingState} from '../lib/living-blueprint/core';
export default function LivingGraph({state}:{state:LivingState}){
 const g=useMemo(()=>livingGraph(state),[state]),[selected,setSelected]=useState('self');
 const colors={self:'#e0f2fe',lesson:'#67e8f9',entry:'#c4b5fd',tag:'#fbbf24'};
 const visible=[g.nodes[0],...g.nodes.slice(1).filter(n=>n.kind==='tag'),...g.nodes.slice(1).filter(n=>n.kind!=='tag').slice(-55)];
 const points=new Map(visible.map((n,i)=>{const a=i*2.399963,r=i===0?0:24+Math.sqrt(i/Math.max(1,visible.length-1))*124;return [n.id,{x:180+Math.cos(a)*r,y:160+Math.sin(a)*r*.85}]}));
 const node=g.nodes.find(n=>n.id===selected)??g.nodes[0];
 return <div className="space-y-3"><svg viewBox="0 0 360 320" className="w-full max-h-[420px] bg-black/30 rounded-xl" aria-label="Personal learning knowledge graph">
 <defs><radialGradient id="living-glow"><stop stopColor="#38bdf8" stopOpacity=".22"/><stop offset="1" stopColor="#38bdf8" stopOpacity="0"/></radialGradient></defs>
 <circle cx="180" cy="160" r="155" fill="url(#living-glow)"/>
 {[55,100,145].map(r=><ellipse key={r} cx="180" cy="160" rx={r} ry={r*.85} fill="none" stroke="#164e63" strokeDasharray="3 6"/>)}
 {g.edges.filter(e=>points.has(e.from)&&points.has(e.to)).map((e,i)=>{const a=points.get(e.from)!,b=points.get(e.to)!;return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.from===selected||e.to===selected?'#fbbf24':'#38bdf8'} strokeOpacity={(e.from===selected||e.to===selected)?0.8:0.2}/>;})}
 {visible.map(n=>{const p=points.get(n.id)!;return <g key={n.id} role="button" tabIndex={0} aria-label={n.label} onClick={()=>setSelected(n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(n.id);}}} className="cursor-pointer"><circle cx={p.x} cy={p.y} r="12" fill={colors[n.kind]} opacity=".12"/><circle cx={p.x} cy={p.y} r={n.id==='self'?8:n.id===selected?6:3.5} fill={colors[n.kind]}/>{(n.id===selected||n.kind==='self')&&<text x={p.x} y={p.y+20} fill="#dbeafe" fontSize="9" textAnchor="middle">{n.kind==='self'?'SELF':n.label.slice(0,22)}</text>}</g>;})}
 </svg><div className="text-xs text-slate-400">{g.nodes.length} total nodes · {g.edges.length} relationships · showing recent 55 learning/entry nodes plus topic nodes</div><label className="block text-xs text-cyan-200">Inspect any node<select className="block w-full bg-slate-950 border border-cyan-900 rounded p-2 mt-1" value={node.id} onChange={e=>setSelected(e.target.value)}>{g.nodes.map(n=><option key={n.id} value={n.id}>{n.label}{n.date?' · '+n.date:''}</option>)}</select></label><div className="rounded-lg bg-white/5 border border-white/10 p-3 break-words"><strong>{node.label}</strong><p className="text-sm text-slate-300 whitespace-pre-wrap">{node.detail}</p></div></div>;
}
