
import {groupKey} from './customerGroups';
type Customer={id:number;collection_group:string};
type Debt={id:number;customer_id:number};
type Due={debtId:number;dueDate:string;balance:number};
export function summarizeRoutes(customers:Customer[],debts:Debt[],dues:Due[],asOf:string){
 const routeByCustomer=new Map(customers.map(x=>[x.id,x.collection_group]));
 const customerByDebt=new Map(debts.map(x=>[x.id,x.customer_id]));
 const result=new Map<string,{key:string;label:string;amount:number;overdue:number;customerIds:Set<number>;debtIds:Set<number>}>();
 for(const due of dues){
  if(due.dueDate>asOf||due.balance<=0)continue;
  const id=customerByDebt.get(due.debtId);
  if(id===undefined||!routeByCustomer.has(id))continue;
  const label=routeByCustomer.get(id)??'',key=groupKey(label);
  let row=result.get(key);
  if(!row){row={key,label:label.trim()||'Unassigned',amount:0,overdue:0,customerIds:new Set(),debtIds:new Set()};result.set(key,row);}
  row.amount+=due.balance;if(due.dueDate<asOf)row.overdue+=due.balance;row.customerIds.add(id);row.debtIds.add(due.debtId);
 }
 return [...result.values()].map(({customerIds,debtIds,...r})=>({...r,customers:customerIds.size,debts:debtIds.size})).sort((a,b)=>b.amount-a.amount||a.label.localeCompare(b.label));
}
