import {DerivationSchema, type Derivation, type Numerology, VERSION} from './schemas';
import {validDate} from './time';
export const PYTHAGOREAN=Object.freeze(Object.fromEntries([...('ABCDEFGHIJKLMNOPQRSTUVWXYZ')].map((c,i)=>[c,i%9+1])) as Record<string,number>);
export const CHALDEAN=Object.freeze({A:1,I:1,J:1,Q:1,Y:1,B:2,K:2,R:2,C:3,G:3,L:3,S:3,D:4,M:4,T:4,E:5,H:5,N:5,X:5,U:6,V:6,W:6,O:7,Z:7,F:8,P:8} as Record<string,number>);
export function normalizeName(s:string){
 const n=s.normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase().trim().replace(/\s+/g,' ');
 if(s.length>300||!/^[A-Z '’-]+$/.test(n)||!/[A-Z]/.test(n))throw new Error('Provide Latin letters or an explicit Latin transliteration.');
 return n;
}
type Policy=Derivation['policy'];
export function reduce(total:number,policy:Policy){
 if(!Number.isSafeInteger(total)||total<0)throw new Error('Nonnegative integer required');
 if(policy!=='digital-root'&&policy!=='preserve-11-22-33')throw new Error('Unknown reduction policy');
 let n=total;const reductions:Derivation['reductions']=[],masters:Derivation['masters']=[];
 const record=()=>{if(n===11||n===22||n===33)masters.push({value:n,stepIndex:reductions.length,preserved:policy==='preserve-11-22-33'});};
 record();while(n>9&&!(policy==='preserve-11-22-33'&&[11,22,33].includes(n))){const digits=String(n).split('').map(Number),output=digits.reduce((a,b)=>a+b,0);reductions.push({input:n,digits,output});n=output;record();}
 return {value:n,reductions,masters};
}
type Terms=Derivation['terms'];
const termsFor=(n:string,table:Readonly<Record<string,number>>,filter:(s:string)=>boolean=()=>true):Terms=>[...n].flatMap((token,index)=>Object.prototype.hasOwnProperty.call(table,token)&&filter(token)?[{token,index,value:table[token]}]:[]);
function derive(system:Derivation['system'],metric:string,input:string,normalizedInput:string,terms:Terms,inputRefs:string[],suffix=metric):Derivation{
 const total=terms.reduce((s,t)=>s+t.value,0),policy:Policy=system==='pythagorean'?'preserve-11-22-33':'digital-root';
 return DerivationSchema.parse({id:system+':'+suffix,system,metric,input,normalizedInput,terms,total,policy,...reduce(total,policy),provenance:{kind:'calculation',method:system+'.'+metric+'.v1',version:VERSION,inputRefs,sourceRefs:[]}});
}
const nameRef=['input:name'],dateRef=['input:birth-date'];
const components=(n:string,system:Derivation['system'],table:Readonly<Record<string,number>>)=>n.split(' ').filter(w=>/[A-Z]/.test(w)).map((w,i)=>derive(system,'name-component',w,w,termsFor(w,table),nameRef,'component:'+i));
export function calculatePythagorean(name:string,date:string):Numerology{
 if(!validDate(date))throw new Error('Invalid birth date');
 const n=normalizeName(name),digits=date.replace(/-/g,'');
 const life=derive('pythagorean','life-path',date,digits,[...digits].map((token,index)=>({token,index,value:Number(token)})),dateRef);
 const nameMetric=(metric:string,filter?:(s:string)=>boolean)=>derive('pythagorean',metric,name,n,termsFor(n,PYTHAGOREAN,filter),nameRef);
 const expression=nameMetric('expression'),vowels=nameMetric('soul-urge',c=>'AEIOU'.includes(c)),consonants=nameMetric('personality',c=>!'AEIOU'.includes(c));
 const [,m,d]=date.split('-').map(Number);
 const dateMetric=(metric:string,items:[string,number][],refs:string[])=>derive('pythagorean',metric,items.map(x=>x[0]).join(' + '),items.map(x=>x[1]).join(' + '),items.map(([token,value],index)=>({token,value,index})),refs);
 return {system:'pythagorean',derivations:[life,expression,vowels,consonants,dateMetric('birthday',[['day',d]],dateRef),dateMetric('attitude',[['month',m],['day',d]],dateRef),dateMetric('maturity',[['life-path',life.value],['expression',expression.value]],[life.id,expression.id]),...components(n,'pythagorean',PYTHAGOREAN)]};
}
export function calculateChaldean(name:string):Numerology{
 const n=normalizeName(name);
 return {system:'chaldean',derivations:[derive('chaldean','name-compound',name,n,termsFor(n,CHALDEAN),nameRef),...components(n,'chaldean',CHALDEAN)]};
}
