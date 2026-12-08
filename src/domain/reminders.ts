import {validDate} from './ledger';
import {addDays} from './calendar';
export type ReminderPreference={enabled:boolean;named:boolean;hour:number;minute:number};
export const defaultReminder:ReminderPreference={enabled:false,named:false,hour:8,minute:0};
type Due={debtId:number;dueDate:string;balance:number};
type Debt={id:number;customer_id:number};
type Customer={id:number;name:string};
export function validPreference(p:unknown):p is ReminderPreference{
 if(!p||typeof p!=='object')return false;const x=p as Partial<ReminderPreference>;
 return typeof x.enabled==='boolean'&&typeof x.named==='boolean'&&typeof x.hour==='number'&&Number.isInteger(x.hour)&&x.hour>=0&&x.hour<=23&&typeof x.minute==='number'&&Number.isInteger(x.minute)&&x.minute>=0&&x.minute<=59;
}
export function reminderPlan(customers:Customer[],debts:Debt[],dues:Due[],day:string,p:ReminderPreference){
 validDate(day);if(!validPreference(p))throw new Error('Invalid reminder settings.');
 if(!p.enabled)return [];
 const names=new Map(customers.map(c=>[c.id,c.name])),owners=new Map(debts.map(d=>[d.id,d.customer_id]));
 const days=new Map<string,Set<number>>(),end=addDays(day,29);
 for(const r of dues){
  if(r.balance<=0||r.dueDate>end)continue;
  const id=owners.get(r.debtId);if(id===undefined||!names.has(id))continue;
  const date=r.dueDate<day?day:r.dueDate;
  let ids=days.get(date);if(!ids){ids=new Set();days.set(date,ids);}ids.add(id);
 }
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,ids])=>{
  const count=ids.size;const list=[...ids].sort((a,b)=>a-b).slice(0,3).map(id=>Array.from((names.get(id)??'Customer').replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,32).join('')||'Customer');
  const body=p.named?list.join(', ')+(count>3?' + '+(count-3)+' more':'')+' — tingbayad na karon. Review Collections.':count+' customer'+(count===1?' has':'s have')+' scheduled or overdue hulog. Open Collections to review.';
  return {date,count,title:'Tingbayad na karon!',body};
 });
}
export function localReminderTime(date:string,p:ReminderPreference){
 const d=validDate(date);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),p.hour,p.minute,0,0);
}
