import {assertMoney,itemTotal,schedule,customSchedule,validDate,peso,type Frequency,type Installment,type Item} from './ledger';
import {interestQuote} from './interestQuote';
import {boundedText,debtDescription,textLimits} from './backupLimits';
export function loanTotal(kind:'cash'|'item',cash:number,items:Item[],interestRate?:string){
 if(kind==='item'){if(interestRate!==undefined)throw new Error('Cash loan interest is not available for item utang.');const total=itemTotal(items);return {principal:total,interest:0,total};}
 assertMoney(cash);if(cash<=0)throw new Error('Enter a positive cash amount.');
 return interestRate===undefined?{principal:cash,interest:0,total:cash}:interestQuote((cash/100).toFixed(2),interestRate);
}
export function loanDescription(description:string,kind:'cash'|'item',items:Item[],terms:ReturnType<typeof loanTotal>,interestRate?:string,weekdaysOnly=false){
 const base=debtDescription(description,kind,items);
 const suffix=(interestRate!==undefined?' | Principal '+peso(terms.principal)+' + agreed flat interest '+peso(terms.interest)+' ('+interestRate.trim()+'% whole term)':'')+(weekdaysOnly?' | Daily, Mon–Fri':'');
 return boundedText(base+suffix,'Description including agreed terms',textLimits.description);
}
export function loanSchedule(total:number,down:number,installment:number,first:string,frequency:Frequency,createdOn:string,custom:Installment[]=[],weekdaysOnly=false){
 if(weekdaysOnly&&frequency!=='daily')throw new Error('Weekdays-only option applies to daily schedules.');
 if(frequency!=='custom'&&first<createdOn)throw new Error('First due date cannot be before the utang date.');
 if(frequency==='custom')return {rows:customSchedule(total,down,custom,createdOn),storageFrequency:'custom' as Frequency};
 const standard=schedule(total,down,installment,first,frequency);
 if(!weekdaysOnly)return {rows:standard,storageFrequency:frequency};
 const d=validDate(first),rows:Installment[]=[];
 for(const r of standard){while(d.getUTCDay()===0||d.getUTCDay()===6)d.setUTCDate(d.getUTCDate()+1);const dueDate=d.toISOString().slice(0,10);validDate(dueDate);rows.push({dueDate,amount:r.amount});d.setUTCDate(d.getUTCDate()+1);}
 return {rows:customSchedule(total,down,rows,createdOn),storageFrequency:'custom' as Frequency};
}
