export const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
export const OFFSET = /^(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/;
export function validDate(s: string): boolean {
  if (!DATE.test(s) || s.startsWith('0000')) return false;
  const ms = Date.parse(s+'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === s;
}
export function resolveBirthTime(input: {localDate:string;localTime:string;utcOffset:string;timeZone?:string}) {
  if (!validDate(input.localDate) || !TIME.test(input.localTime) || !OFFSET.test(input.utcOffset) || input.utcOffset==='-00:00') throw new Error('Valid local date, time and explicit UTC offset required.');
  const time=input.localTime.length===5?input.localTime+':00':input.localTime;
  const local=input.localDate+'T'+time;
  const offset=input.utcOffset==='Z'?'+00:00':input.utcOffset;
  const minutes=(offset[0]==='-'?-1:1)*(Number(offset.slice(1,3))*60+Number(offset.slice(4,6)));
  const milliseconds=Date.parse(local+'Z')-minutes*60000;
  const utc=new Date(milliseconds).toISOString();
  if(!/^\d{4}-/.test(utc)||utc.startsWith('0000')) throw new Error('UTC date out of range');
  if(input.timeZone){
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:input.timeZone,calendar:'gregory',numberingSystem:'latn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(milliseconds));
    const get=(key:string)=>parts.find(p=>p.type===key)?.value??'';
    if(get('year').padStart(4,'0')+'-'+get('month')+'-'+get('day')+'T'+get('hour')+':'+get('minute')+':'+get('second')!==local) throw new Error('Offset disagrees with historical time zone or local time does not exist.');
  }
  const julianDateUtc=milliseconds/86400000+2440587.5;
  return {utc,offsetMinutes:minutes,julianDateUtc,zoneValidation:input.timeZone?'matched-runtime-tzdb' as const:'not-supplied' as const,steps:[{operation:'Local civil time',value:local},{operation:'Subtract UTC offset (minutes)',value:minutes},{operation:'Resolved UTC instant',value:utc},{operation:'UTC Julian date',value:julianDateUtc}]};
}
