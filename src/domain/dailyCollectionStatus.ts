import {validDate} from './ledger';
type Debt={id:number;customer_id:number;balance:number};
type Due={debtId:number;dueDate:string;amount:number;balance:number};
type Payment={debt_id:number;amount:number;paid_on:string;kind:string;reversed_on:string|null};
export type DailyStatus={scheduled:number;applied:number;short:number;arrears:number;received:number;balance:number;debts:number};
const empty=():DailyStatus=>({scheduled:0,applied:0,short:0,arrears:0,received:0,balance:0,debts:0});
export function dailyCollectionStatus(debts:readonly Debt[],dues:readonly Due[],payments:readonly Payment[],day:string){
 validDate(day);const byDebt=new Map<number,DailyStatus>(),byCustomer=new Map<number,DailyStatus>(),owners=new Map<number,number>();
 for(const d of debts){owners.set(d.id,d.customer_id);byDebt.set(d.id,{...empty(),balance:d.balance,debts:1});}
 for(const d of dues){const row=byDebt.get(d.debtId);if(!row)continue;if(d.dueDate===day){row.scheduled+=d.amount;row.applied+=d.amount-d.balance;row.short+=d.balance;}else if(d.dueDate<day)row.arrears+=d.balance;}
 for(const p of payments){if(p.kind==='regular'&&p.paid_on===day&&p.reversed_on===null){const row=byDebt.get(p.debt_id);if(row)row.received+=p.amount;}}
 for(const [id,row] of byDebt){const owner=owners.get(id);if(owner===undefined)continue;const sum=byCustomer.get(owner)??empty();sum.scheduled+=row.scheduled;sum.applied+=row.applied;sum.short+=row.short;sum.arrears+=row.arrears;sum.received+=row.received;sum.balance+=row.balance;sum.debts++;byCustomer.set(owner,sum);}
 return {byDebt,byCustomer};
}
export function dailyLabel(x:DailyStatus|undefined){if(!x||!x.debts)return 'No utang';if(x.balance===0)return 'Fully paid';if(x.arrears>0)return 'Overdue';if(x.short>0)return x.applied>0?'Partial today':'Due today';if(x.scheduled>0)return 'Paid today';return 'Upcoming';}
