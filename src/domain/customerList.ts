import {matchesCustomer} from './customerGroups';
export const customerFilters=['All','Active','Overdue','Paid','No utang'] as const;
export type CustomerFilter=typeof customerFilters[number];
type Customer={id:number;name:string;contact:string;collection_group:string};
type Debt={id:number;customer_id:number;balance:number};
type Due={debtId:number;dueDate:string;balance:number};
export function customerSummaries(customers:Customer[],debts:Debt[],dues:Due[],day:string){
 const balances=new Map<number,{balance:number;count:number;overdue:number}>();const owner=new Map<number,number>();
 for(const d of debts){owner.set(d.id,d.customer_id);const v=balances.get(d.customer_id)??{balance:0,count:0,overdue:0};v.balance+=d.balance;v.count++;balances.set(d.customer_id,v);}
 for(const r of dues){if(r.dueDate>=day||r.balance<=0)continue;const id=owner.get(r.debtId);if(id===undefined)continue;const v=balances.get(id);if(v)v.overdue+=r.balance;}
 return customers.map(customer=>{const v=balances.get(customer.id)??{balance:0,count:0,overdue:0};const status:Exclude<CustomerFilter,'All'>=v.count===0?'No utang':v.balance===0?'Paid':v.overdue>0?'Overdue':'Active';return {...customer,...v,status};});
}
export function filterCustomers<T extends Customer&{status:Exclude<CustomerFilter,'All'>}>(customers:T[],group:string|null,query:string,filter:CustomerFilter){return customers.filter(c=>matchesCustomer(c,group,query)&&(filter==='All'||c.status===filter||filter==='Active'&&c.status==='Overdue'));}
