import {validDate} from './ledger';
type Payment={id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';reversed_on:string|null};
type Debt={id:number;customer_name:string;description:string};
const cell=(v:string|number)=>{
 if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Invalid CSV number.');return String(v);}
 // Flatten control characters; neutralize formula-like strings including leading spaces.
 let text=v.replace(/[\u0000-\u001f\u007f]/g,' ');
 if(/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
};
export function csvRows(rows:(string|number)[][]){return '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';}
export function receiptCsv(payments:Payment[],debts:Debt[],start:string,end:string){
 validDate(start);validDate(end);if(start>end)throw new Error('Invalid report dates.');
 const byId=new Map(debts.map(d=>[d.id,d]));
 const rows:(string|number)[][]=[['Event','Event date','Payment reference','Original payment date','Debt ID','Customer','Description','Payment type','Status','Original amount (PHP)','Valid receipt (PHP)','Correction amount (PHP)']];
 for(const p of payments){
  const d=byId.get(p.debt_id);if(!d)throw new Error('Payment has no matching debt.');
  const common=[p.id,p.paid_on,p.debt_id,d.customer_name,d.description,p.kind==='down'?'Down payment':'Hulog'];
  if(p.paid_on>=start&&p.paid_on<=end)rows.push(['Receipt',p.paid_on,...common,p.reversed_on?'Corrected':'Valid',p.amount/100,p.reversed_on?0:p.amount/100,0]);
  if(p.reversed_on&&p.reversed_on>=start&&p.reversed_on<=end)rows.push(['Correction',p.reversed_on,...common,'Corrected',p.amount/100,0,p.amount/100]);
 }
 return csvRows(rows);
}
