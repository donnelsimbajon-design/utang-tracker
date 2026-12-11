import {validateBackup,type Row} from './backup';
import {allocate,validDate} from './ledger';
export type Cell=string|number;
export type ReportTab={title:string;rows:Cell[][]};
export const titles=['Summary','Customers','Utang','Items','Installments','Payments','Corrections','Visits','Products'] as const;
const n=(r:Row,k:string)=>Number(r[k]);
const s=(r:Row,k:string)=>String(r[k]);
const php=(n:number)=>n/100;
export function sheetsReport(input:unknown,day:string,exportedAt:string):ReportTab[]{
 validDate(day);if(!Number.isFinite(Date.parse(exportedAt)))throw new Error('Invalid export date.');
 const b=validateBackup(input).tables;
 const corrected=new Set(b.payment_reversals.map(r=>n(r,'payment_id')));
 const paid=new Map<number,number>(),regular=new Map<number,number>();
 for(const p of b.payments){if(corrected.has(n(p,'id')))continue;const id=n(p,'debt_id');paid.set(id,(paid.get(id)??0)+n(p,'amount'));if(p.kind==='regular')regular.set(id,(regular.get(id)??0)+n(p,'amount'));}
 const dueRows=new Map<number,Row[]>();for(const r of b.installments){const id=n(r,'debt_id');const rows=dueRows.get(id)??[];rows.push(r);dueRows.set(id,rows);}
 const names=new Map(b.customers.map(r=>[n(r,'id'),s(r,'name')]));
 const balances=new Map<number,number>();let total=0,received=0,due=0,overdue=0;
 const installmentRows:Cell[][]=[];
 const debtRows=b.debts.map(d=>{const id=n(d,'id'),cust=n(d,'customer_id'),original=n(d,'total'),p=paid.get(id)??0,balance=original-p;total+=original;received+=p;balances.set(cust,(balances.get(cust)??0)+balance);
 const rows=(dueRows.get(id)??[]).sort((a,b)=>s(a,'due_date').localeCompare(s(b,'due_date')));const plan=allocate(rows.map(r=>({dueDate:s(r,'due_date'),amount:n(r,'amount')})),regular.get(id)??0,day);let debtDue=0;for(let i=0;i<plan.length;i++){const x=plan[i]!,r=rows[i]!;if(x.dueDate<=day)debtDue+=x.balance;if(x.dueDate<day)overdue+=x.balance;installmentRows.push([n(r,'id'),id,x.dueDate,php(x.amount),php(x.applied),php(x.balance),x.status]);}due+=debtDue;
 return [id,cust,names.get(cust)??'',s(d,'description'),s(d,'created_on'),d.schedule_mode==='custom'?'custom':d.schedule_mode==='legacy'?'unknown':s(d,'frequency'),php(original),php(p),php(balance),php(debtDue)];});
 const tab=(title:string,header:string[],rows:Cell[][]):ReportTab=>({title,rows:[header,...rows]});
 return [
 tab('Summary',['Metric','Value'],[['Report format','Utang Tracker reporting v1'],['Ledger date',day],['Exported at UTC',exportedAt],['Currency','PHP'],['Customers',b.customers.length],['Utang records',b.debts.length],['Original amount (PHP)',php(total)],['Valid payments (PHP)',php(received)],['Remaining (PHP)',php(total-received)],['Due now (PHP)',php(due)],['Overdue (PHP)',php(overdue)],['Notice','Read-only reporting copy; not a recovery backup. Do not edit managed tabs.']]),
 tab('Customers',['Customer ID','Name','Collection group','Remaining (PHP)'],b.customers.map(r=>[n(r,'id'),s(r,'name'),s(r,'collection_group'),php(balances.get(n(r,'id'))??0)])),
 tab('Utang',['Debt ID','Customer ID','Customer','Description','Date','Schedule','Original (PHP)','Paid (PHP)','Remaining (PHP)','Due now (PHP)'],debtRows),
 tab('Items',['Item ID','Debt ID','Item','Quantity','Unit price (PHP)'],b.debt_items.map(r=>[n(r,'id'),n(r,'debt_id'),s(r,'name'),n(r,'quantity'),php(n(r,'unit_price'))])),
 tab('Installments',['Installment ID','Debt ID','Due date','Scheduled (PHP)','Applied (PHP)','Remaining (PHP)','Status'],installmentRows),
 tab('Payments',['Payment ID','Debt ID','Date','Type','Amount (PHP)','Status'],b.payments.map(r=>[n(r,'id'),n(r,'debt_id'),s(r,'paid_on'),s(r,'kind'),php(n(r,'amount')),corrected.has(n(r,'id'))?'Corrected (excluded)':'Valid'])),
 tab('Corrections',['Correction ID','Payment ID','Correction date'],b.payment_reversals.map(r=>[n(r,'id'),n(r,'payment_id'),s(r,'reversed_on')])),
 tab('Visits',['Visit ID','Customer ID','Date','Outcome','Follow-up'],b.collection_visits.map(r=>[n(r,'id'),n(r,'customer_id'),s(r,'visited_on'),s(r,'outcome'),s(r,'follow_up')])),
 tab('Products',['Product ID','Name','Unit price (PHP)'],b.products.map(r=>[n(r,'id'),s(r,'name'),php(n(r,'unit_price'))]))
 ];
}
// Explicit stringValue prevents formula interpretation, including names beginning with '='.
export function cellValue(value:Cell){return typeof value==='number'?{numberValue:value}:{stringValue:value};}
export function reportMatches(expected:Cell[][],actual:unknown){if(!Array.isArray(actual)||actual.length!==expected.length)return false;return expected.every((row,i)=>{const got=actual[i];return Array.isArray(got)&&got.length<=row.length&&row.every((v,j)=>(got[j]??'')===v);});}
