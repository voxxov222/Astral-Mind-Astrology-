import * as AE from 'astronomy-engine';
import {Bodies,Signs,VERSION,ExactBirthSchema,ChartSchema,type ExactBirth,type Chart,type Provenance} from './schemas';
import {resolveBirthTime} from './time';
const norm=(v:number)=>((v%360)+360)%360;
const prov=(method:string,inputRefs:string[]):Provenance=>({kind:'calculation',method,version:VERSION,inputRefs,sourceRefs:['source:astronomy-engine']});
export function calculateAstronomy(input:ExactBirth):Chart{
 const birth=ExactBirthSchema.parse(input),timeTrace=resolveBirthTime(birth),date=new Date(timeTrace.utc),c=birth.coordinates;
 const observer=new AE.Observer(c.latitude,c.longitude,c.elevationMeters);
 const positions:Chart['positions']=Bodies.map(body=>{
   const target=AE.Body[body],vector=AE.GeoVector(target,date,true),ecl=AE.Ecliptic(vector),longitudeDeg=norm(ecl.elon);
   const eq=AE.Equator(target,date,observer,true,true),hor=AE.Horizon(date,observer,eq.ra,eq.dec);
   return {id:'planet:'+body.toLowerCase(),body,longitudeDeg,latitudeDeg:ecl.elat,distanceAu:Math.hypot(vector.x,vector.y,vector.z),sign:Signs[Math.floor(longitudeDeg/30)],degreeInSign:longitudeDeg%30,
    observer:{raHours:((eq.ra%24)+24)%24,declinationDeg:eq.dec,distanceAu:eq.dist,azimuthDeg:norm(hor.azimuth),altitudeDeg:hor.altitude},
    trace:{vectorAu:[vector.x,vector.y,vector.z],frame:'EQJ to ECT',utc:timeTrace.utc,library:'astronomy-engine',libraryVersion:'2.1.19',steps:['GeoVector(body, utc, aberration=true)','Ecliptic(EQJ vector) to true ecliptic of date','Normalize longitude; divide by 30 for tropical sign','Equator(body, utc, observer, ofDate=true, aberration=true)','Horizon(utc, observer, ra, dec), no refraction']},provenance:prov('astronomy-engine.apparent-position.v1',['input:birth-date','input:birth-time','input:coordinates'])};
 });
 const defs=[['conjunction',0,8],['sextile',60,4],['square',90,6],['trine',120,6],['opposition',180,8]] as const;
 const aspects:Chart['aspects']=[];
 for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){const a=positions[i],b=positions[j],d=Math.abs(a.longitudeDeg-b.longitudeDeg),separationDeg=Math.min(d,360-d);for(const [kind,exactAngleDeg,maxOrbDeg]of defs){const orbDeg=Math.abs(separationDeg-exactAngleDeg);if(orbDeg<=maxOrbDeg)aspects.push({id:'aspect:'+a.body+':'+b.body+':'+kind,from:a.id,to:b.id,kind,separationDeg,exactAngleDeg,maxOrbDeg,orbDeg,provenance:prov('major-aspects.fixed-orbs.v1',[a.id,b.id])});}}
 return ChartSchema.parse({system:'tropical',utc:timeTrace.utc,timeTrace,coordinates:c,positions,aspects,unavailable:['houses','ascendant','midheaven','lunar-nodes','retrograde-status']});
}
