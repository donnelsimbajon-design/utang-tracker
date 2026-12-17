import {boundedText,textLimits} from './backupLimits';
export type Frequency = 'daily' | 'weekly' | 'biweekly' | 'every15days' | 'kinsenas' | 'monthly' | 'once' | 'custom';
export type Installment = { dueDate: string; amount: number };
export type Item = { name: string; quantity: number; price: number };
export const MAX_MONEY = 100_000_000_00;
export function money(value: string): number {
  const s = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error('Enter a valid peso amount (up to 2 decimals).');
  const [whole, fraction = ''] = s.split('.');
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  assertMoney(n); return n;
}
export function assertMoney(n: number) {
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_MONEY) throw new Error('Amount is outside the supported range.');
}
export function peso(n: number) { return new Intl.NumberFormat('en-PH', {style:'currency',currency:'PHP'}).format(n/100); }
export function validDate(s: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('Use YYYY-MM-DD for dates.');
  const d = new Date(s+'T00:00:00Z');
  if (!Number.isFinite(+d) || d.toISOString().slice(0,10) !== s || s < '1900-01-01' || s > '9999-12-31') throw new Error('Invalid date.');
  return d;
}
// Philippine calendar dates are independent of the device's configured time zone.
export function today(now:Date=new Date()): string {
  return new Date(now.getTime()+8*60*60*1000).toISOString().slice(0,10);
}
export function dueAt(first: string, f: Frequency, index: number): string {
  const d = validDate(first);
  if (!Number.isInteger(index) || index < 0) throw new Error('Invalid installment index.');
  if (f === 'custom') throw new Error('Custom schedules require explicit dates.');
  if (f === 'kinsenas') {
    const last=new Date(d); last.setUTCMonth(last.getUTCMonth()+1,0);
    if(d.getUTCDate()!==15 && d.getUTCDate()!==last.getUTCDate()) throw new Error('Kinsenas starts on the 15th or last day of a month.');
    const slot=(d.getUTCDate()===15?0:1)+index;
    d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+Math.floor(slot/2));
    if(slot%2===0)d.setUTCDate(15);else d.setUTCMonth(d.getUTCMonth()+1,0);
  } else if (f === 'monthly') {
    const day=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+index);
    const last=new Date(d); last.setUTCMonth(last.getUTCMonth()+1,0); d.setUTCDate(Math.min(day,last.getUTCDate()));
  } else if (f !== 'once') { d.setUTCDate(d.getUTCDate()+index*({daily:1,weekly:7,biweekly:14,every15days:15}[f])); }
  const result=d.toISOString().slice(0,10); validDate(result); return result;
}
export function itemTotal(items: Item[]) {
  if (!items.length) throw new Error('Add at least one item.');
  let total=0;
  for (const item of items) {
    boundedText(item.name,'Item name',textLimits.item);
    if (!item.name.trim() || !Number.isSafeInteger(item.quantity) || item.quantity<1 || item.price<=0) throw new Error('Invalid item name, quantity or price.');
    assertMoney(item.price); total+=item.quantity*item.price; assertMoney(total);
  } return total;
}
export function schedule(total: number, down: number, installment: number, first: string, f: Frequency): Installment[] {
  [total,down,installment].forEach(assertMoney); validDate(first);
  if(f==='custom')throw new Error('Use explicit custom installments.');
  if (!total || down>total) throw new Error('Total must be positive; down payment cannot exceed total.');
  let remaining=total-down; if (!remaining) return [];
  if (f==='once') return [{dueDate:first,amount:remaining}];
  if (!installment || Math.ceil(remaining/installment)>520) throw new Error('Enter a payment amount that creates 1–520 installments.');
  const result: Installment[]=[];
  while (remaining>0) { const amount=Math.min(remaining,installment); result.push({dueDate:dueAt(first,f,result.length),amount}); remaining-=amount; }
  return result;
}
export function allocate(plan: Installment[], paid: number, asOf: string) {
  assertMoney(paid); validDate(asOf);
  const total=plan.reduce((s,r)=>s+r.amount,0); if (paid>total) throw new Error('Payment exceeds scheduled amount.');
  let rest=paid;
  return plan.map(r=>{ const applied=Math.min(rest,r.amount); rest-=applied; const balance=r.amount-applied;
    return {...r,applied,balance,status:balance===0?'Paid':r.dueDate<asOf?'Overdue':applied>0?'Partial':r.dueDate===asOf?'Due today':'Upcoming'};
  });
}

export function customSchedule(total:number,down:number,rows:Installment[],createdOn:string):Installment[]{
 assertMoney(total);assertMoney(down);validDate(createdOn);
 if(!total||down>total||rows.length>520)throw new Error('Invalid total, down payment or number of installments.');
 const remaining=total-down;
 if(remaining===0){if(rows.length)throw new Error('A fully paid debt has no installments.');return [];}
 if(!rows.length)throw new Error('Add at least one custom installment.');
 const plan=rows.map(row=>{validDate(row.dueDate);assertMoney(row.amount);if(row.amount===0||row.dueDate<createdOn)throw new Error('Use positive amounts and dates on or after today.');return {...row};}).sort((x,y)=>x.dueDate.localeCompare(y.dueDate));
 let sum=0;const seen=new Set<string>();
 for(const row of plan){if(seen.has(row.dueDate))throw new Error('Use only one installment per date.');seen.add(row.dueDate);sum+=row.amount;assertMoney(sum);}
 if(sum!==remaining)throw new Error('Custom installments must total exactly '+peso(remaining)+'.');
 return plan;
}

export function validateOrigination(createdOn:string,asOf:string){validDate(createdOn);validDate(asOf);if(createdOn>asOf)throw new Error('Utang date cannot be in the future.');return createdOn;}

// One tap uses the configured installment, capped at actual due and remaining balance.
export function quickInstallmentAmount(rows:readonly {dueDate:string;amount:number;balance:number}[],day:string,remaining:number){
 validDate(day);assertMoney(remaining);const due=rows.filter(r=>r.dueDate<=day&&r.balance>0).slice().sort((a,b)=>a.dueDate.localeCompare(b.dueDate));const target=due.find(r=>r.dueDate===day)??due[0];return target?Math.min(target.amount,remaining,due.reduce((n,r)=>n+r.balance,0)):0;
}
