import {peso,validDate} from './ledger';
import {paymentFacts} from './analytics';
type Customer={id:number;name:string;collection_group:string};
type Debt={id:number;customer_id:number;description:string;total:number;paid:number;balance:number};
type Payment={id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
type Due={debtId:number;dueDate:string;balance:number;amount?:number};
export function customerStatement(customer:Customer,debts:Debt[],payments:Payment[],dues:Due[],day:string){
 validDate(day);
 const records=debts.filter(d=>d.customer_id===customer.id);
 const ids=new Set(records.map(d=>d.id));
 const history=payments.filter(p=>ids.has(p.debt_id)).sort((a,b)=>b.paid_on.localeCompare(a.paid_on)||b.id-a.id);
 let dueNow=0;const next=new Map<number,string>();
 for(const d of dues){if(!ids.has(d.debtId)||d.balance<=0)continue;if(d.dueDate<=day)dueNow+=d.balance;
 else if(!next.has(d.debtId)||d.dueDate<(next.get(d.debtId)??''))next.set(d.debtId,d.dueDate);}
 const entries=records.map(d=>({...d,nextDue:next.get(d.id)??null}));
 return {customer,day,entries,history,dueNow,facts:paymentFacts(history,dues.filter(d=>ids.has(d.debtId)).map(d=>({...d,amount:d.amount??d.balance})),day),total:records.reduce((n,d)=>n+d.total,0),paid:records.reduce((n,d)=>n+d.paid,0),balance:records.reduce((n,d)=>n+d.balance,0),active:records.filter(d=>d.balance>0).length};
}
export type Statement=ReturnType<typeof customerStatement>;
export function statementText(s:Statement){
 const clean=(x:string)=>x.replace(/[\r\n\t]+/g,' ').trim();
 const descriptions=new Map(s.entries.map(d=>[d.id,d.description]));
 return ['UTANG TRACKER','Customer account statement','Customer: '+clean(s.customer.name),'As of '+s.day,'Original total: '+peso(s.total),'Valid payments: '+peso(s.paid),'Outstanding: '+peso(s.balance),'Due now: '+peso(s.dueNow),'','Utang records',...s.entries.map(d=>'#'+d.id+' '+clean(d.description)+' | Original '+peso(d.total)+' | Paid '+peso(d.paid)+' | Balance '+peso(d.balance)+(d.nextDue?' | Next future due '+d.nextDue:'')),'','Payment history',...s.history.map(p=>p.paid_on+' | #'+p.id+' | '+clean(descriptions.get(p.debt_id)??'Utang')+' | '+peso(p.amount)+' | '+(p.kind==='down'?'Down payment':'Hulog')+(p.reversed_on?' | CORRECTED '+p.reversed_on:'')),'','Personal ledger statement. Not an official invoice or tax receipt.'].join('\n');
}
