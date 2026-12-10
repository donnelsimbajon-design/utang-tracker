import {validDate} from './ledger';
import {addDays} from './calendar';
type Payment={amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
type Due={debtId:number;dueDate:string;amount:number;balance:number};
type Debt={id:number;customer_id:number;balance:number};
export function collectionAnalytics(payments:Payment[],dues:Due[],debts:Debt[],day:string,length:7|30){
 validDate(day);if(length!==7&&length!==30)throw new Error('Choose 7 or 30 days.');
 const start=addDays(day,1-length);
 const days=Array.from({length},(_,i)=>({date:addDays(start,i),regular:0,down:0,total:0,count:0}));
 const byDay=new Map(days.map(d=>[d.date,d]));
 for(const p of payments){if(p.reversed_on!==null)continue;const row=byDay.get(p.paid_on);if(!row)continue;if(p.kind==='down')row.down+=p.amount;else row.regular+=p.amount;row.total+=p.amount;row.count++;}
 const byDebt=new Map(debts.map(d=>[d.id,d]));
 const buckets=[{label:'1–7 days',amount:0},{label:'8–30 days',amount:0},{label:'31+ days',amount:0}];
 const overdueCustomers=new Set<number>();let overdue=0,dueToday=0;
 const week=addDays(day,-7),month=addDays(day,-30);
 for(const r of dues){if(r.balance<=0)continue;if(r.dueDate===day)dueToday+=r.balance;if(r.dueDate>=day)continue;
  const index=r.dueDate>=week?0:r.dueDate>=month?1:2;buckets[index]!.amount+=r.balance;overdue+=r.balance;const debt=byDebt.get(r.debtId);if(debt)overdueCustomers.add(debt.customer_id);
 }
 return {start,day,days,total:days.reduce((s,d)=>s+d.total,0),count:days.reduce((s,d)=>s+d.count,0),overdue,dueToday,overdueCustomers:overdueCustomers.size,buckets};
}
export function paymentFacts(payments:Payment[],dues:Due[],day:string){
 validDate(day);const valid=payments.filter(p=>p.reversed_on===null&&p.paid_on<=day);
 const regular=valid.filter(p=>p.kind==='regular');
 const overdue=dues.filter(d=>d.dueDate<day&&d.balance>0);
 const last=regular.reduce<string|null>((date,p)=>date===null||p.paid_on>date?p.paid_on:date,null);
 return {validHulogCount:regular.length,lastHulog:last,overdueInstallments:overdue.length,overdueAmount:overdue.reduce((n,d)=>n+d.balance,0)};
}
