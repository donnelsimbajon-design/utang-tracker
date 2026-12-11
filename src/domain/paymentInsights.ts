import {validDate,assertMoney} from './ledger';
import {addDays} from './calendar';
export type InsightRange=7|30|90;
type Due={debtId:number;dueDate:string;amount:number};
type Receipt={id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
export type InstallmentStatus='On time'|'Paid late'|'Partial overdue'|'Missed'|'Due today'|'Upcoming';
type InstallmentFact=Due&{applied:number;paidByDue:number;completedOn:string|null;status:InstallmentStatus};
export function paymentInsights(dues:readonly Due[],payments:readonly Receipt[],day:string,range:InsightRange){
 validDate(day);if(![7,30,90].includes(range))throw new Error('Invalid activity range.');
 const start=addDays(day,1-range),width=range===7?1:range===30?5:15;
 const buckets=Array.from({length:Math.ceil(range/width)},(_,i)=>({start:addDays(start,i*width),end:addDays(start,Math.min(range-1,(i+1)*width-1)),regular:0,down:0,total:0,count:0}));
 const valid=payments.filter(p=>p.reversed_on===null&&p.paid_on<=day).sort((a,b)=>a.paid_on.localeCompare(b.paid_on)||a.id-b.id);
 const byDebt=new Map<number,InstallmentFact[]>();
 for(const d of dues){validDate(d.dueDate);assertMoney(d.amount);if(d.amount<=0)throw new Error('Invalid installment.');const rows=byDebt.get(d.debtId)??[];rows.push({...d,applied:0,paidByDue:0,completedOn:null,status:'Upcoming'});byDebt.set(d.debtId,rows);}
 for(const rows of byDebt.values())rows.sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 const cursors=new Map<number,number>();
 for(const p of valid){assertMoney(p.amount);validDate(p.paid_on);if(p.paid_on>=start){const index=Math.floor((+validDate(p.paid_on)-+validDate(start))/86400000/width);const b=buckets[index];if(b){b.total+=p.amount;b.count++;if(p.kind==='down')b.down+=p.amount;else b.regular+=p.amount;}}
 if(p.kind!=='regular')continue;const rows=byDebt.get(p.debt_id)??[];let index=cursors.get(p.debt_id)??0,remaining=p.amount;
 while(remaining>0&&index<rows.length){const r=rows[index]!;const amount=Math.min(remaining,r.amount-r.applied);r.applied+=amount;remaining-=amount;if(p.paid_on<=r.dueDate)r.paidByDue+=amount;if(r.applied===r.amount){r.completedOn=p.paid_on;index++;}}
 if(remaining>0)throw new Error('Recorded hulog exceeds its installment schedule.');cursors.set(p.debt_id,index);
 }
 const installments=[...byDebt.values()].flat().map(r=>{const status:InstallmentStatus=r.completedOn!==null?(r.completedOn<=r.dueDate?'On time':'Paid late'):r.dueDate<day?(r.applied>0?'Partial overdue':'Missed'):r.dueDate===day?'Due today':'Upcoming';return {...r,status};}).sort((a,b)=>b.dueDate.localeCompare(a.dueDate)||a.debtId-b.debtId);
 const matured=installments.filter(r=>r.dueDate>=start&&r.dueDate<day);
 const count=(status:InstallmentStatus)=>matured.filter(r=>r.status===status).length;
 const onTime=count('On time'),late=count('Paid late'),partial=count('Partial overdue'),missed=count('Missed');
 const arrears=installments.filter(r=>r.dueDate<day).reduce((n,r)=>n+r.amount-r.applied,0);
 const dueToday=installments.filter(r=>r.dueDate===day).reduce((n,r)=>n+r.amount-r.applied,0);
 return {start,day,buckets,total:buckets.reduce((n,b)=>n+b.total,0),regular:buckets.reduce((n,b)=>n+b.regular,0),down:buckets.reduce((n,b)=>n+b.down,0),matured:matured.length,onTime,late,partial,missed,arrears,dueToday,installments:installments.filter(r=>r.dueDate>=start&&r.dueDate<=day),upcoming:installments.filter(r=>r.dueDate>day&&r.applied<r.amount).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,3)};
}
