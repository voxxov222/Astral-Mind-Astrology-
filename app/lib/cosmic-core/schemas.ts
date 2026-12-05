import {z} from 'zod';
import {validDate,TIME,OFFSET} from './time';
export const VERSION='1.0.0';
const id=z.string().min(1).max(160);
const num=z.number().finite();
const uint=z.number().int().nonnegative();
const degrees=num.min(0).lt(360);
export const SourceSchema=z.object({id,title:z.string().min(1),url:z.url().optional(),citation:z.string().optional(),version:z.string().optional()}).strict();
export const ProvenanceSchema=z.discriminatedUnion('kind',[
  z.object({kind:z.literal('calculation'),method:id,version:id,inputRefs:z.array(id).min(1),sourceRefs:z.array(id)}).strict(),
  z.object({kind:z.literal('user-input'),inputRefs:z.array(id).min(1)}).strict(),
  z.object({kind:z.literal('documented-source'),sourceRefs:z.array(id).min(1)}).strict(),
  z.object({kind:z.literal('symbolic-interpretation'),tradition:z.string().min(1),sourceRefs:z.array(id),inputRefs:z.array(id).min(1),status:z.enum(['hypothesis','traditional','user-confirmed'])}).strict()
]);
export const CoordinatesSchema=z.object({latitude:num.min(-90).max(90),longitude:num.min(-180).max(180),elevationMeters:num.min(-500).max(10000).default(0)}).strict();
export const BirthDateSchema=z.string().refine(validDate,'Invalid calendar date');
export const ExactBirthSchema=z.object({localDate:BirthDateSchema,localTime:z.string().regex(TIME),utcOffset:z.string().regex(OFFSET).refine(x=>x!=='-00:00'),timeZone:z.string().min(1).max(100).optional(),coordinates:CoordinatesSchema,place:z.string().max(300).optional()}).strict();
export const IdentitySchema=z.object({id,birthName:z.string().trim().min(1).max(300),numerologyName:z.string().trim().min(1).max(300),preferredName:z.string().max(300).optional(),birth:z.discriminatedUnion('precision',[ExactBirthSchema.extend({precision:z.literal('exact')}),z.object({precision:z.literal('date-only'),localDate:BirthDateSchema,place:z.string().max(300).optional()}).strict()])}).strict();
export const TermSchema=z.object({token:z.string(),index:uint,value:uint}).strict();
export const ReductionSchema=z.object({input:uint,digits:z.array(uint.max(9)).min(1),output:uint}).strict();
export const MasterSchema=z.object({value:z.union([z.literal(11),z.literal(22),z.literal(33)]),stepIndex:uint,preserved:z.boolean()}).strict();
export const DerivationSchema=z.object({id,system:z.enum(['pythagorean','chaldean']),metric:id,input:z.string(),normalizedInput:z.string(),terms:z.array(TermSchema),total:uint,reductions:z.array(ReductionSchema),value:uint,policy:z.enum(['preserve-11-22-33','digital-root']),masters:z.array(MasterSchema),provenance:ProvenanceSchema}).strict().superRefine((d,ctx)=>{
  const fail=(message:string)=>ctx.addIssue({code:'custom',message});
  let n=d.total;
  if(d.terms.reduce((s,t)=>s+t.value,0)!==n)fail('Term sum must equal total');
  const occurrences: {value:number;stepIndex:number;preserved:boolean}[]=[];
  const master=(x:number)=>[11,22,33].includes(x);
  const stop=(x:number)=>x<=9||(d.policy==='preserve-11-22-33'&&master(x));
  const observe=(stepIndex:number)=>{if(master(n))occurrences.push({value:n,stepIndex,preserved:d.policy==='preserve-11-22-33'});};
  observe(0);
  d.reductions.forEach((s,i)=>{if(stop(n)||s.input!==n||s.digits.join('')!==String(n)||s.output!==s.digits.reduce((a,b)=>a+b,0))fail('Invalid reduction chain');n=s.output;observe(i+1);});
  if(n!==d.value||!stop(n))fail('Invalid final value');
  if(JSON.stringify(occurrences)!==JSON.stringify(d.masters.map(m=>({value:m.value,stepIndex:m.stepIndex,preserved:m.preserved}))))fail('Invalid master occurrences');
  if(d.provenance.kind!=='calculation')fail('Calculation provenance required');
});
export const NumerologySchema=z.object({system:z.enum(['pythagorean','chaldean']),derivations:z.array(DerivationSchema).min(1)}).strict();
export const Bodies=['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'] as const;
export const Signs=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'] as const;
export const PositionSchema=z.object({id,body:z.enum(Bodies),longitudeDeg:degrees,latitudeDeg:num.min(-90).max(90),distanceAu:num.positive(),sign:z.enum(Signs),degreeInSign:num.min(0).lt(30),observer:z.object({raHours:num.min(0).lt(24),declinationDeg:num.min(-90).max(90),distanceAu:num.positive(),azimuthDeg:degrees,altitudeDeg:num.min(-90).max(90)}).strict(),trace:z.object({vectorAu:z.tuple([num,num,num]),frame:z.literal('EQJ to ECT'),utc:z.iso.datetime(),library:z.literal('astronomy-engine'),libraryVersion:z.literal('2.1.19'),steps:z.array(z.string()).min(1)}).strict(),provenance:ProvenanceSchema}).strict();
export const AspectSchema=z.object({id,from:id,to:id,kind:z.enum(['conjunction','sextile','square','trine','opposition']),separationDeg:num.min(0).max(180),exactAngleDeg:num.min(0).max(180),orbDeg:num.nonnegative(),maxOrbDeg:num.nonnegative(),provenance:ProvenanceSchema}).strict();
export const ChartSchema=z.object({system:z.literal('tropical'),utc:z.iso.datetime(),timeTrace:z.object({utc:z.iso.datetime(),offsetMinutes:z.number().int(),julianDateUtc:num,zoneValidation:z.enum(['matched-runtime-tzdb','not-supplied']),steps:z.array(z.object({operation:z.string(),value:z.union([z.string(),num])}))}),coordinates:CoordinatesSchema,positions:z.array(PositionSchema).length(10),aspects:z.array(AspectSchema),unavailable:z.array(z.string())}).strict().superRefine((c,ctx)=>{
  if(new Set(c.positions.map(p=>p.body)).size!==10||new Set(c.positions.map(p=>p.id)).size!==10||c.timeTrace.utc!==c.utc||c.positions.some(p=>p.trace.utc!==c.utc||Signs[Math.floor(p.longitudeDeg/30)]!==p.sign||Math.abs(p.degreeInSign-p.longitudeDeg%30)>1e-9))ctx.addIssue({code:'custom',message:'Chart identity, time or longitude inconsistent'});
  const pos=new Map(c.positions.map(p=>[p.id,p]));
  for(const a of c.aspects){const x=pos.get(a.from),y=pos.get(a.to);if(!x||!y||a.from===a.to){ctx.addIssue({code:'custom',message:'Aspect references invalid'});continue;}const d=Math.abs(x.longitudeDeg-y.longitudeDeg);if(Math.abs(Math.min(d,360-d)-a.separationDeg)>1e-8||Math.abs(Math.abs(a.separationDeg-a.exactAngleDeg)-a.orbDeg)>1e-8||a.orbDeg>a.maxOrbDeg)ctx.addIssue({code:'custom',message:'Aspect geometry inconsistent'});}
});
export const SymbolicAssociationSchema=z.object({id,label:z.string().min(1),tradition:z.string().min(1),description:z.string().min(1),provenance:ProvenanceSchema}).strict().refine(a=>a.provenance.kind==='symbolic-interpretation'||a.provenance.kind==='documented-source','Symbolic/source provenance required');
export const NodeSchema=z.object({id,kind:z.enum(['identity','input','number','planet','aspect','symbol','source']),label:z.string().min(1),resultRef:id.optional(),provenance:ProvenanceSchema}).strict();
export const EdgeSchema=z.object({id,from:id,to:id,kind:z.enum(['derived-from','same-number','aspect','symbolic-association','cites','contradicts']),provenance:ProvenanceSchema}).strict();
export const GraphSchema=z.object({nodes:z.array(NodeSchema),edges:z.array(EdgeSchema)}).strict().superRefine((g,ctx)=>{
 const ids=new Set(g.nodes.map(n=>n.id));
 if(ids.size!==g.nodes.length||new Set(g.edges.map(e=>e.id)).size!==g.edges.length||g.edges.some(e=>!ids.has(e.from)||!ids.has(e.to)||e.from===e.to))ctx.addIssue({code:'custom',message:'Duplicate graph ID or dangling/self edge'});
});
export const BlueprintSchema=z.object({version:z.literal(VERSION),identity:IdentitySchema,numerology:z.array(NumerologySchema).length(2),chart:ChartSchema.nullable(),sources:z.array(SourceSchema),associations:z.array(SymbolicAssociationSchema),graph:GraphSchema}).strict().superRefine((b,ctx)=>{
 const sourceIds=new Set(b.sources.map(s=>s.id)),nodeIds=new Set(b.graph.nodes.map(n=>n.id));
 const results=[...b.numerology.flatMap(n=>n.derivations),...(b.chart?.positions??[]),...(b.chart?.aspects??[]),...b.associations];
 const refs=new Set([...nodeIds,...results.map(r=>r.id)]);
 if(sourceIds.size!==b.sources.length||new Set(results.map(r=>r.id)).size!==results.length||new Set(b.numerology.map(n=>n.system)).size!==2)ctx.addIssue({code:'custom',message:'Duplicate source/result or numerology system'});
 for(const x of [...results,...b.graph.nodes,...b.graph.edges]){
  const p=x.provenance;
  if(('sourceRefs'in p&&p.sourceRefs.some(r=>!sourceIds.has(r)))||('inputRefs'in p&&p.inputRefs.some(r=>!refs.has(r))))ctx.addIssue({code:'custom',message:'Unresolved provenance reference: '+x.id});
 }
 if(b.graph.nodes.some(n=>n.resultRef&&!refs.has(n.resultRef)))ctx.addIssue({code:'custom',message:'Unresolved graph result'});
 if((b.identity.birth.precision==='exact')!==!!b.chart)ctx.addIssue({code:'custom',message:'Birth precision/chart mismatch'});
});
export type Identity=z.infer<typeof IdentitySchema>;
export type ExactBirth=z.infer<typeof ExactBirthSchema>;
export type Derivation=z.infer<typeof DerivationSchema>;
export type Numerology=z.infer<typeof NumerologySchema>;
export type Chart=z.infer<typeof ChartSchema>;
export type Blueprint=z.infer<typeof BlueprintSchema>;
export type Provenance=z.infer<typeof ProvenanceSchema>;
export type Graph=z.infer<typeof GraphSchema>;
export type SymbolicAssociation=z.infer<typeof SymbolicAssociationSchema>;
