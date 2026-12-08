import {validDate} from './ledger';
type Due={debtId:number;dueDate:string;balance:number};
export function addDays(date:string,n:number){const d=validDate(date);if(!Number.isInteger(n))throw new Error('Invalid day offset.');d.setUTCDate(d.getUTCDate()+n);const result=d.toISOString().slice(0,10);validDate(result);return result;}
export function collectionCalendar<T extends Due>(rows:T[],asOf:string,days:number){
 validDate(asOf);if(!Number.isInteger(days)||days<1||days>31)throw new Error('Choose 1–31 days.');
 const dates=Array.from({length:days},(_,i)=>({date:addDays(asOf,i),amount:0,debts:new Set<number>()}));
 const byDate=new Map(dates.map(d=>[d.date,d]));
 const past=new Map<number,number>();
 for(const row of rows){if(row.balance<=0)continue;
  if(row.dueDate<asOf){past.set(row.debtId,(past.get(row.debtId)??0)+row.balance);continue;}
  const day=byDate.get(row.dueDate);if(day){day.amount+=row.balance;day.debts.add(row.debtId);}
 }
 return {arrears:[...past.values()].reduce((sum,x)=>sum+x,0),arrearsDebts:past.size,days:dates.map(({debts,...d})=>({...d,debtCount:debts.size})),total:dates.reduce((sum,x)=>sum+x.amount,0)};
}
export function dueOnDate<T extends Due>(rows:T[],date:string){validDate(date);return rows.filter(r=>r.dueDate===date&&r.balance>0);}
