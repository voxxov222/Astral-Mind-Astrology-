export * from './schemas';
export * from './time';
export * from './numerology';
export * from './astronomy';
import {BlueprintSchema,IdentitySchema,VERSION,type Blueprint,type Graph,type Provenance} from './schemas';
import {calculatePythagorean,calculateChaldean} from './numerology';
import {calculateAstronomy} from './astronomy';
export function calculateBlueprint(input:unknown):Blueprint{
 const identity=IdentitySchema.parse(input);
 const numerology=[calculatePythagorean(identity.numerologyName,identity.birth.localDate),calculateChaldean(identity.numerologyName)];
 const chart=identity.birth.precision==='exact'?calculateAstronomy((({precision:_,...b})=>b)(identity.birth)):null;
 const nodes:Graph['nodes']=[],edges:Graph['edges']=[];
 const inputNode=(id:string,label:string)=>nodes.push({id,kind:'input',label,provenance:{kind:'user-input',inputRefs:[id]}});
 inputNode('input:name','Numerology name');inputNode('input:birth-date','Civil birth date');
 if(chart){inputNode('input:birth-time','Birth time and explicit UTC offset');inputNode('input:coordinates','Observer coordinates');}
 const sources=chart?[{id:'source:astronomy-engine',title:'Astronomy Engine',url:'https://github.com/cosinekitty/astronomy',version:'2.1.19'}]:[];
 for(const s of sources)nodes.push({id:s.id,kind:'source',label:s.title,provenance:{kind:'documented-source',sourceRefs:[s.id]}});
 const nums=numerology.flatMap(p=>p.derivations);
 for(const r of nums)nodes.push({id:r.id,kind:'number',label:r.metric+': '+r.value,resultRef:r.id,provenance:r.provenance});
 for(const p of chart?.positions??[])nodes.push({id:p.id,kind:'planet',label:p.body+' '+p.sign,resultRef:p.id,provenance:p.provenance});
 for(const a of chart?.aspects??[])nodes.push({id:a.id,kind:'aspect',label:a.kind,resultRef:a.id,provenance:a.provenance});
 for(const n of nodes){const p=n.provenance;if(p.kind==='calculation'){for(const ref of p.inputRefs)edges.push({id:n.id+':from:'+ref,from:n.id,to:ref,kind:'derived-from',provenance:p});for(const ref of p.sourceRefs)edges.push({id:n.id+':cites:'+ref,from:n.id,to:ref,kind:'cites',provenance:p});}}
 for(let i=0;i<nums.length;i++)for(let j=i+1;j<nums.length;j++){const a=nums[i],b=nums[j];if(a.value===b.value){const provenance:Provenance={kind:'calculation',method:'equal-reduced-value.v1',version:VERSION,inputRefs:[a.id,b.id],sourceRefs:[]};edges.push({id:'match:'+a.id+':'+b.id,from:a.id,to:b.id,kind:'same-number',provenance});}}
 return BlueprintSchema.parse({version:VERSION,identity,numerology,chart,sources,associations:[],graph:{nodes,edges}});
}
