import {assertMoney,validDate} from './ledger';
type Unpaid={dueDate:string;balance:number};
export function previewPayment(rows:Unpaid[],amount:number,asOf:string){
 assertMoney(amount);validDate(asOf);if(amount===0)throw new Error('Enter a positive payment.');
 let remaining=amount,dueApplied=0,advanceApplied=0;
 const sorted=rows.filter(x=>x.balance>0).slice().sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 const total=sorted.reduce((n,r)=>n+r.balance,0);
 if(amount>total)throw new Error('Payment exceeds the remaining balance.');
 const allocations=[];
 for(const row of sorted){if(!remaining)break;const applied=Math.min(remaining,row.balance);remaining-=applied;
 if(row.dueDate<=asOf)dueApplied+=applied;else advanceApplied+=applied;
 allocations.push({dueDate:row.dueDate,applied,balanceAfter:row.balance-applied});}
 return {allocations,dueApplied,advanceApplied,balanceAfter:total-amount,dueAfter:sorted.filter(x=>x.dueDate<=asOf).reduce((n,x)=>n+x.balance,0)-dueApplied};
}
