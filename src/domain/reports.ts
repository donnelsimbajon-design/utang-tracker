import {validDate} from './ledger';
export type Period='Today'|'This week'|'This month';
export function periodStart(end:string,period:Period):string{
 const d=validDate(end);
 if(period==='This week')d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));
 if(period==='This month')d.setUTCDate(1);
 return d.toISOString().slice(0,10);
}
type Receipt={amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
export function summarizeReceipts(payments:Receipt[],start:string,end:string){
 validDate(start);validDate(end);if(start>end)throw new Error('Invalid report date range.');
 let down=0,regular=0,count=0,reversed=0,corrections=0;
 for(const p of payments){
  if(p.reversed_on!==null){if(p.reversed_on>=start&&p.reversed_on<=end){reversed+=p.amount;corrections++;}continue;}
  if(p.paid_on<start||p.paid_on>end)continue;
  if(p.kind==='down')down+=p.amount;else regular+=p.amount;count++;
 }
 return {down,regular,total:down+regular,count,reversed,corrections};
}
