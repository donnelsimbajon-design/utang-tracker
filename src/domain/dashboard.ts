import {validDate} from './ledger';
type Due={dueDate:string;balance:number};
type Receipt={id:number;paid_on:string;reversed_on:string|null};
export function dashboardActivity<T extends Receipt>(dues:readonly Due[],payments:readonly T[],day:string){
 validDate(day);let overdue=0,dueToday=0;
 for(const due of dues){if(due.balance<=0)continue;if(due.dueDate<day)overdue+=due.balance;else if(due.dueDate===day)dueToday+=due.balance;}
 const recent=payments.filter(p=>p.reversed_on===null&&p.paid_on<=day).sort((a,b)=>b.paid_on.localeCompare(a.paid_on)||b.id-a.id).slice(0,3);
 return {overdue,dueToday,recent};
}
