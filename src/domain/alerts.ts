import {validDate} from './ledger';
type Debt={id:number;customer_id:number;balance:number};
type Due={debtId:number;dueDate:string;balance:number};
type Payment={id:number;debt_id:number;paid_on:string;reversed_on:string|null};
export function alertSummary<D extends Debt,P extends Payment>(debts:readonly D[],dues:readonly Due[],payments:readonly P[],day:string){
 validDate(day);const active=debts.filter(d=>d.balance>0),owners=new Map(active.map(d=>[d.id,d.customer_id])),dueToday=new Set<number>(),overdue=new Set<number>();
 for(const r of dues){const id=owners.get(r.debtId);if(id===undefined||r.balance<=0)continue;if(r.dueDate===day)dueToday.add(id);else if(r.dueDate<day)overdue.add(id);}
 const dueNow=new Set([...dueToday,...overdue]),unpaid=new Set(active.map(d=>d.customer_id)),paidToday=payments.filter(p=>p.reversed_on===null&&p.paid_on===day).sort((a,b)=>b.id-a.id);
 const fullyPaidToday=new Set<number>();const byDebt=new Map(debts.map(d=>[d.id,d]));
 for(const p of paidToday){const d=byDebt.get(p.debt_id);if(d&&!unpaid.has(d.customer_id))fullyPaidToday.add(d.customer_id);}
 return {activeDebts:active.length,unpaidCustomers:unpaid.size,dueToday:dueToday.size,overdue:overdue.size,dueNow:dueNow.size,paidToday,fullyPaidToday:fullyPaidToday.size};
}
export function paymentAlert(name:string,balance:number,named:boolean){
 const clean=Array.from(name.replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,32).join('')||'Customer';
 return {title:balance===0?'Utang fully paid':'Hulog recorded',body:(named?clean+' — ':'')+(balance===0?'An utang is now fully paid.':'A payment was saved.')+' Open Utang Tracker to review.'};
}
