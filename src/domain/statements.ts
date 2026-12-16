import {peso,validDate} from './ledger';
import {dailyCollectionStatus} from './dailyCollectionStatus';
import {paymentFacts} from './analytics';
type Customer={id:number;name:string;collection_group:string;purok?:string;street?:string};
type Debt={id:number;customer_id:number;description:string;total:number;paid:number;balance:number;frequency?:string};
type Item={debt_id:number;name:string;quantity:number;unit_price:number};
type Payment={id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
type Due={debtId:number;dueDate:string;balance:number;amount?:number};
export function customerStatement(customer:Customer,debts:Debt[],payments:Payment[],dues:Due[],day:string,items:Item[]=[]){
 validDate(day);
 const records=debts.filter(d=>d.customer_id===customer.id);
 const ids=new Set(records.map(d=>d.id));
 const history=payments.filter(p=>ids.has(p.debt_id)).sort((a,b)=>b.paid_on.localeCompare(a.paid_on)||b.id-a.id);
 let dueNow=0;const next=new Map<number,{date:string;amount:number}>();const dueByDebt=new Map<number,number>();
 for(const d of dues){if(!ids.has(d.debtId)||d.balance<=0)continue;if(d.dueDate<=day){dueNow+=d.balance;dueByDebt.set(d.debtId,(dueByDebt.get(d.debtId)??0)+d.balance);}
 else {const old=next.get(d.debtId);if(!old||d.dueDate<old.date)next.set(d.debtId,{date:d.dueDate,amount:d.balance});else if(d.dueDate===old.date)old.amount+=d.balance;}}
 const ownItems=new Map<number,Item[]>();for(const i of items){if(!ids.has(i.debt_id))continue;const rows=ownItems.get(i.debt_id)??[];rows.push({debt_id:i.debt_id,name:i.name,quantity:i.quantity,unit_price:i.unit_price});ownItems.set(i.debt_id,rows);}
 const entries=records.map(d=>({...d,nextDue:next.get(d.id)?.date??null,nextAmount:next.get(d.id)?.amount??0,dueNow:dueByDebt.get(d.id)??0,items:ownItems.get(d.id)??[]}));
 const nextDate=entries.reduce<string|null>((date,d)=>d.nextDue&&(date===null||d.nextDue<date)?d.nextDue:date,null);
 const nextAmount=entries.filter(d=>nextDate!==null&&d.nextDue===nextDate).reduce((n,d)=>n+d.nextAmount,0);
 const insightDues=dues.filter(d=>ids.has(d.debtId)).map(d=>({debtId:d.debtId,dueDate:d.dueDate,amount:d.amount}));
 return {daily:dailyCollectionStatus(records,dues.map(d=>({...d,amount:d.amount??d.balance})),history,day).byCustomer.get(customer.id),customer,day,entries,history,insightDues,dueNow,nextDate,nextAmount,facts:paymentFacts(history,dues.filter(d=>ids.has(d.debtId)).map(d=>({...d,amount:d.amount??d.balance})),day),total:records.reduce((n,d)=>n+d.total,0),paid:records.reduce((n,d)=>n+d.paid,0),balance:records.reduce((n,d)=>n+d.balance,0),active:records.filter(d=>d.balance>0).length};
}
export type Statement=ReturnType<typeof customerStatement>;
export function statementText(s:Statement){
 const clean=(x:string)=>x.replace(/[\r\n\t]+/g,' ').trim();
 const descriptions=new Map(s.entries.map(d=>[d.id,d.description]));
 return ['UTANG TRACKER','Customer account statement','Customer: '+clean(s.customer.name),'As of '+s.day,'Original total: '+peso(s.total),'Valid payments: '+peso(s.paid),'Outstanding: '+peso(s.balance),'Due now: '+peso(s.dueNow),'','Utang records',...s.entries.map(d=>'#'+d.id+' '+clean(d.description)+' | Original '+peso(d.total)+' | Paid '+peso(d.paid)+' | Balance '+peso(d.balance)+(d.nextDue?' | Next future due '+d.nextDue:'')),'','Payment history',...s.history.map(p=>p.paid_on+' | #'+p.id+' | '+clean(descriptions.get(p.debt_id)??'Utang')+' | '+peso(p.amount)+' | '+(p.kind==='down'?'Down payment':'Hulog')+(p.reversed_on?' | CORRECTED '+p.reversed_on:'')),'','Personal ledger statement. Not an official invoice or tax receipt.'].join('\n');
}
