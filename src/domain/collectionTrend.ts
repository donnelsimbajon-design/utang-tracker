import {validDate} from './ledger';
import {addDays} from './calendar';
export const chartPeriods=['Daily','Weekly','Monthly','Yearly'] as const;
export type ChartPeriod=typeof chartPeriods[number];
type Receipt={amount:number;paid_on:string;reversed_on:string|null};
type Bucket={label:string;start:string;end:string;total:number;count:number};
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export function collectionTrend(receipts:readonly Receipt[],day:string,period:ChartPeriod){
 const date=validDate(day),year=date.getUTCFullYear(),month=date.getUTCMonth();
 const buckets:Bucket[]=[];
 const add=(label:string,start:string,end:string)=>buckets.push({label,start,end,total:0,count:0});
 if(period==='Daily'){
  for(let i=6;i>=0;i--){const d=addDays(day,-i);add(d.slice(5),d,d);}
 }else if(period==='Weekly'){
  const monday=addDays(day,-((date.getUTCDay()+6)%7));
  for(let i=7;i>=0;i--){const start=addDays(monday,-7*i);add(start.slice(5),start,addDays(start,6));}
 }else if(period==='Monthly'){
  for(let i=11;i>=0;i--){const d=new Date(Date.UTC(year,month-i,1));const start=d.toISOString().slice(0,10);const end=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).toISOString().slice(0,10);add(months[d.getUTCMonth()]!,start,end);}
 }else if(period==='Yearly'){
  for(let i=4;i>=0;i--){const y=year-i;add(String(y),String(y)+'-01-01',String(y)+'-12-31');}
 }else throw new Error('Unknown chart period');
 for(const p of receipts){if(p.reversed_on!==null||p.paid_on>day)continue;const b=buckets.find(b=>p.paid_on>=b.start&&p.paid_on<=b.end);if(b){b.total+=p.amount;b.count++;}}
 return {buckets,total:buckets.reduce((s,b)=>s+b.total,0),count:buckets.reduce((s,b)=>s+b.count,0),start:buckets[0]!.start,end:day};
}
