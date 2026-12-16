import {validDate} from './ledger';
import {addDays} from './calendar';
import {latestVisits,type Visit} from './visits';
export type ReminderPreference={enabled:boolean;named:boolean;hour:number;minute:number;scheduled?:boolean;overdue?:boolean;promises?:boolean;repeatUnpaid?:boolean;paymentAlerts?:boolean;visitAlerts?:boolean};
export const defaultReminder:ReminderPreference={enabled:false,named:false,hour:8,minute:0,scheduled:true,overdue:true,promises:true,repeatUnpaid:false,paymentAlerts:false,visitAlerts:false};
type Due={debtId:number;dueDate:string;balance:number};
type Debt={id:number;customer_id:number;balance?:number};
type Customer={id:number;name:string};
export function validPreference(p:unknown):p is ReminderPreference{
 if(!p||typeof p!=='object')return false;const x=p as Partial<ReminderPreference>;
 return typeof x.enabled==='boolean'&&typeof x.named==='boolean'&&typeof x.hour==='number'&&Number.isInteger(x.hour)&&x.hour>=0&&x.hour<=23&&typeof x.minute==='number'&&Number.isInteger(x.minute)&&x.minute>=0&&x.minute<=59&&[x.scheduled,x.overdue,x.promises,x.repeatUnpaid,x.paymentAlerts,x.visitAlerts].every(v=>v===undefined||typeof v==='boolean');
}
export function reminderPlan(customers:Customer[],debts:Debt[],dues:Due[],day:string,p:ReminderPreference,visits:Visit[]=[]){
 validDate(day);if(!validPreference(p))throw new Error('Invalid reminder settings.');
 if(!p.enabled)return [];
 const names=new Map(customers.map(c=>[c.id,c.name])),owners=new Map(debts.map(d=>[d.id,d.customer_id]));
 const days=new Map<string,{dues:Set<number>;follow:Set<number>}>(),end=addDays(day,29),repeatFrom=new Map<number,string>();
 const group=(date:string)=>{let g=days.get(date);if(!g){g={dues:new Set(),follow:new Set()};days.set(date,g);}return g;};
 for(const r of dues){
  if(r.balance<=0||r.dueDate>end)continue;
  const id=owners.get(r.debtId);if(id===undefined||!names.has(id))continue;
  const date=r.dueDate<day?day:r.dueDate;
  if(r.dueDate>=day?p.scheduled!==false:p.overdue!==false)group(date).dues.add(id);
  if(p.repeatUnpaid){const first=r.dueDate<day?day:addDays(r.dueDate,1);const prior=repeatFrom.get(id);if(first<=end&&(prior===undefined||first<prior))repeatFrom.set(id,first);}
 }
 if(p.repeatUnpaid)for(const [id,first] of repeatFrom){for(let i=0;i<30;i++){const date=addDays(first,i);if(date>end)break;group(date).dues.add(id);}}
 const balances=new Map<number,number>();for(const debt of debts)balances.set(debt.customer_id,(balances.get(debt.customer_id)??0)+(debt.balance??0));
 if(p.promises!==false)for(const visit of latestVisits(visits).values()){if(!visit.follow_up||visit.follow_up>end||!names.has(visit.customer_id)||(balances.get(visit.customer_id)??0)<=0)continue;group(visit.follow_up<day?day:visit.follow_up).follow.add(visit.customer_id);}
 return [...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,g])=>{const ids=new Set([...g.dues,...g.follow]);
  const count=ids.size;const list=[...ids].sort((a,b)=>a-b).slice(0,3).map(id=>Array.from((names.get(id)??'Customer').replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,32).join('')||'Customer');
  if(p.repeatUnpaid){const prefix=p.named?list.join(', ')+(count>3?' + '+(count-3)+' more':'')+' — ':'';return {date,count,title:'Review collections',body:prefix+'Check scheduled or unpaid hulog and follow-ups from the last ledger refresh. Open Utang Tracker for current balances.',followCount:g.follow.size,dueCount:g.dues.size};}
  const body=p.named?list.join(', ')+(count>3?' + '+(count-3)+' more':'')+' — tingbayad na karon. Review Collections.':count+' customer'+(count===1?' has':'s have')+' scheduled or overdue hulog. Open Collections to review.';
  if(g.follow.size){const summary=g.dues.size+' scheduled/overdue · '+g.follow.size+' follow-up'+(g.follow.size===1?'':'s');const prefix=p.named?list.join(', ')+(count>3?' + '+(count-3)+' more':'')+' — ':count+' customer'+(count===1?'':'s')+' — ';return {date,count,title:'Collection & follow-up reminder',body:prefix+summary+'. Open Collections or Follow-ups.',followCount:g.follow.size,dueCount:g.dues.size};}
  return {date,count,title:'Tingbayad na karon!',body,followCount:0,dueCount:g.dues.size};
 });
}
export function localReminderTime(date:string,p:ReminderPreference){
 const d=validDate(date);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),p.hour,p.minute,0,0);
}
