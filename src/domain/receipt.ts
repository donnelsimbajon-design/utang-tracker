import {peso,validDate,assertMoney} from './ledger';
type ReceiptPayment={id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
type ReceiptDebt={id:number;customer_name:string;description:string;balance:number};
export function makeReceipt(payment:ReceiptPayment,debt:ReceiptDebt,asOf:string){
 validDate(asOf);validDate(payment.paid_on);assertMoney(payment.amount);assertMoney(debt.balance);
 if(payment.debt_id!==debt.id||payment.amount<=0||payment.reversed_on!==null)throw new Error('This payment cannot be shared as a valid receipt.');
 // No contact numbers, private notes, or other customer balances.
 const ref='UT-'+String(payment.id).padStart(6,'0');
 const clean=(s:string)=>s.replace(/[\r\n\t]+/g,' ').trim();
 return {reference:ref,text:['UTANG TRACKER','Payment acknowledgment', 'Reference: '+ref,'Customer: '+clean(debt.customer_name),'Utang: '+clean(debt.description),'Received: '+peso(payment.amount),'Payment date: '+payment.paid_on,'Type: '+(payment.kind==='down'?'Down payment':'Hulog'),'Current remaining balance ('+asOf+'): '+peso(debt.balance),'Recorded in a personal ledger. No money was transferred by this app. Not an official tax receipt.'].join('\n')};
}
