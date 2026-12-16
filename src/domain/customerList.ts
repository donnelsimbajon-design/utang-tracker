import {prepareCustomer,customerMatcher,type SearchEntry} from './customerGroups';
export const customerFilters=['All','Active','Overdue','Paid','No utang'] as const;
export type CustomerFilter=typeof customerFilters[number];
type Customer={id:number;name:string;contact:string;collection_group:string;purok?:string;street?:string};
type Debt={id:number;customer_id:number;balance:number;total?:number};
type Due={debtId:number;dueDate:string;balance:number};
export function customerSummaries(customers:Customer[],debts:Debt[],dues:Due[],day:string){
 const balances=new Map<number,{balance:number;count:number;overdue:number;total:number;nextDate:string|null}>();const owner=new Map<number,number>();
 for(const d of debts){owner.set(d.id,d.customer_id);const v=balances.get(d.customer_id)??{balance:0,count:0,overdue:0,total:0,nextDate:null};v.balance+=d.balance;v.total+=d.total??d.balance;v.count++;balances.set(d.customer_id,v);}
 for(const r of dues){if(r.balance<=0)continue;const id=owner.get(r.debtId);if(id===undefined)continue;const v=balances.get(id);if(v){if(r.dueDate<day)v.overdue+=r.balance;if(v.nextDate===null||r.dueDate<v.nextDate)v.nextDate=r.dueDate;}}
 return customers.map(customer=>{const v=balances.get(customer.id)??{balance:0,count:0,overdue:0,total:0,nextDate:null};const status:Exclude<CustomerFilter,'All'>=v.count===0?'No utang':v.balance===0?'Paid':v.overdue>0?'Overdue':'Active';return {...customer,...v,status,searchEntry:prepareCustomer(customer)};});
}
export function filterCustomers<T extends Customer&{status:Exclude<CustomerFilter,'All'>;searchEntry?:SearchEntry}>(customers:T[],group:string|null,query:string,filter:CustomerFilter){const matches=customerMatcher(group,query);return customers.filter(c=>(filter==='All'||c.status===filter||filter==='Active'&&c.status==='Overdue')&&matches(c.searchEntry??prepareCustomer(c)));}
