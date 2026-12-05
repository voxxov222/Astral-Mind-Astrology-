import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateBlueprint,calculatePythagorean,calculateChaldean,calculateAstronomy,resolveBirthTime,reduce,GraphSchema,DerivationSchema} from '../app/lib/cosmic-core';
const birth={localDate:'1983-06-01',localTime:'15:14',utcOffset:'-06:00',timeZone:'America/Edmonton',coordinates:{latitude:53.5461,longitude:-113.4938,elevationMeters:0}};
test('birth date reference and master rules',()=>{
 const p=calculatePythagorean('Example Person',birth.localDate);
 const r=p.derivations.find(x=>x.metric==='life-path')!;
 assert.equal(r.total,28);assert.equal(r.value,1);assert.deepEqual(r.reductions.map(x=>x.output),[10,1]);
 assert.equal(reduce(29,'preserve-11-22-33').value,11);
 assert.equal(reduce(22,'digital-root').value,4);
 assert.equal(reduce(33,'preserve-11-22-33').value,33);
 assert.equal(reduce(22,'digital-root').masters[0].preserved,false);
});
test('letter mapping and name partition (synthetic test name)',()=>{
 const p=calculatePythagorean('Ada Lovelace','1983-06-01').derivations;
 const get=(metric:string)=>p.find(d=>d.metric===metric)!;
 assert.equal(get('expression').total,36);assert.equal(get('expression').value,9);
 assert.equal(get('soul-urge').total,19);assert.equal(get('personality').total,17);
 assert.equal(calculateChaldean('Ada').derivations[0].total,6);
 assert.equal(calculatePythagorean('B Z F','1983-06-01').derivations.find(r=>r.metric==='expression')!.total,16);
 assert.throws(()=>calculateChaldean('中文'));
 assert.equal(DerivationSchema.safeParse({...get('expression'),total:100}).success,false);
});
test('explicit historical time and invalid offset',()=>{
 assert.equal(resolveBirthTime(birth).utc,'1983-06-01T21:14:00.000Z');
 assert.throws(()=>resolveBirthTime({...birth,utcOffset:'-07:00'}));
 assert.throws(()=>resolveBirthTime({...birth,localDate:'1983-02-30'}));
 assert.throws(()=>resolveBirthTime({...birth,localDate:'2024-03-10',localTime:'02:30',utcOffset:'-07:00'}));
});
test('astronomy reference instant, repeatability and location dependence',()=>{
 const chart=calculateAstronomy(birth),sun=chart.positions.find(p=>p.body==='Sun')!;
 assert.equal(chart.positions.length,10);assert.equal(sun.sign,'Gemini');
 // Independent Swiss Ephemeris / Moshier reference longitudes, UTC, geocentric tropical.
 const reference:Record<string,number>={Sun:70.802374,Moon:318.879792,Mercury:48.428318,Venus:115.495916,Mars:71.219912,Jupiter:245.430294,Saturn:208.422349,Uranus:246.950438,Neptune:268.329107,Pluto:207.050261};
 for(const p of chart.positions){const d=Math.abs(p.longitudeDeg-reference[p.body]);assert.ok(Math.min(d,360-d)<0.15,p.body+' differs from reference by '+d+' degrees');}
 assert.deepEqual(chart,calculateAstronomy(birth));
 const elsewhere=calculateAstronomy({...birth,coordinates:{latitude:0,longitude:0,elevationMeters:0}});
 assert.equal(elsewhere.positions[0].longitudeDeg,sun.longitudeDeg);
 assert.notEqual(elsewhere.positions[0].observer.altitudeDeg,sun.observer.altitudeDeg);
});
test('graph validation, date-only mode and deterministic serialization',()=>{
 const input={id:'fixture',birthName:'Ada Lovelace',numerologyName:'Ada Lovelace',birth:{precision:'date-only',localDate:birth.localDate}};
 const b=calculateBlueprint(input);assert.equal(b.chart,null);assert.deepEqual(b,calculateBlueprint(input));
 assert.ok(b.graph.edges.length>0);
 assert.equal(GraphSchema.safeParse({nodes:b.graph.nodes,edges:[...b.graph.edges,{...b.graph.edges[0],id:'invalid',to:'missing'}]}).success,false);
});
