import {validDate} from './ledger';
import {addDays} from './calendar';
import {previewPayment} from './paymentPreview';
import {latestVisits,type Visit} from './visits';
type Due={debtId:number;dueDate:string;balance:number;amount:number};
type Debt={id:number;customer_id:number;balance:number};
export const queueFilters=['Needs attention','Due today','Overdue','Promised today','Upcoming','Partially paid','All'] as const;
export type QueueFilter=typeof queueFilters[number];
export function dueBreakdown(rows:readonly {dueDate:string;balance:number}[],day:string){
 validDate(day);let overdue=0,dueToday=0,upcoming=0,overdueCount=0,firstOverdue:string|null=null,nextDate:string|null=null,nextAmount=0;
 for(const r of rows){if(r.balance<=0)continue;if(r.dueDate<day){overdue+=r.balance;overdueCount++;if(firstOverdue===null||r.dueDate<firstOverdue)firstOverdue=r.dueDate;}else if(r.dueDate===day)dueToday+=r.balance;else{upcoming+=r.balance;if(nextDate===null||r.dueDate<nextDate){nextDate=r.dueDate;nextAmount=r.balance;}else if(r.dueDate===nextDate)nextAmount+=r.balance;}}
 return {overdue,dueToday,dueNow:overdue+dueToday,upcoming,overdueCount,firstOverdue,nextDate,nextAmount,daysOverdue:firstOverdue===null?0:Math.round((+validDate(day)-+validDate(firstOverdue))/86400000)};
}
export function catchUpPreview(rows:readonly {dueDate:string;balance:number}[],amount:number,day:string){
 const p=previewPayment([...rows],amount,day),before=dueBreakdown(rows,day),applied=new Map(p.allocations.map(a=>[a.dueDate,a.applied]));
 const afterRows=rows.map(r=>({...r,balance:r.balance-(applied.get(r.dueDate)??0)}));
 const after=dueBreakdown(afterRows,day),tomorrow=dueBreakdown(afterRows,addDays(day,1));
 return {...p,before,after,arrearsApplied:before.overdue-after.overdue,todayApplied:before.dueToday-after.dueToday,tomorrowDue:tomorrow.dueNow};
}
export function collectionRecovery(debts:readonly Debt[],rows:readonly Due[],visits:Visit[],day:string){
 const owners=new Map(debts.map(d=>[d.id,d.customer_id])),balances=new Map<number,number>(),byDebt=new Map<number,Due[]>(),byCustomer=new Map<number,Due[]>(),openIds=new Map<number,number[]>();
 for(const d of debts){balances.set(d.customer_id,(balances.get(d.customer_id)??0)+d.balance);if(d.balance>0){const ids=openIds.get(d.customer_id)??[];ids.push(d.id);openIds.set(d.customer_id,ids);}}
 for(const r of rows){const id=owners.get(r.debtId);if(id===undefined||r.balance<=0)continue;const a=byDebt.get(r.debtId)??[];a.push(r);byDebt.set(r.debtId,a);const b=byCustomer.get(id)??[];b.push(r);byCustomer.set(id,b);}
 const breakdownByDebt=new Map([...byDebt].map(([id,rs])=>[id,dueBreakdown(rs,day)])),latest=latestVisits(visits);
 const queue=[...balances].filter(([,balance])=>balance>0).map(([customerId,balance])=>{const rows=byCustomer.get(customerId)??[],due=dueBreakdown(rows,day),visit=latest.get(customerId),followDate=visit?.follow_up||null;return {customerId,balance,...due,visit,followDate,followDue:followDate!==null&&followDate<=day,partial:rows.some(r=>r.balance<r.amount),promisedToday:visit?.outcome==='promised'&&followDate===day,openIds:openIds.get(customerId)??[],missed:rows.filter(r=>r.dueDate<day).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.debtId-b.debtId)};}).sort((a,b)=>Number(b.dueNow>0||b.followDue)-Number(a.dueNow>0||a.followDue)||b.daysOverdue-a.daysOverdue||a.customerId-b.customerId);
 return {queue,breakdownByDebt};
}
export type RecoveryRow=ReturnType<typeof collectionRecovery>['queue'][number];
export function queueMatches(x:RecoveryRow,filter:QueueFilter,day:string){switch(filter){case 'Needs attention':return x.dueNow>0||x.followDue;case 'Due today':return x.dueToday>0;case 'Overdue':return x.overdue>0;case 'Promised today':return x.promisedToday;case 'Upcoming':return x.nextDate!==null||(x.followDate!==null&&x.followDate>day);case 'Partially paid':return x.partial;default:return true;}}
export const paymentMethods=['Cash','GCash','Bank transfer','Other','Not specified'] as const;
export type PaymentMethod=typeof paymentMethods[number];
// Store optional method in existing private note field; no schema migration or transfer.
export function paymentNote(method:PaymentMethod,note:string){return method==='Not specified'?note.trim():'Method: '+method+(note.trim()?'\n'+note.trim():'');}
