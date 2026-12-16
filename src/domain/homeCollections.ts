import {validDate} from './ledger';
import {latestVisits,outcomeLabels,type Visit} from './visits';
import {dailyLabel,type DailyStatus} from './dailyCollectionStatus';
type Customer={id:number;name:string;collection_group:string};
export function homeCollectionRows(customers:readonly Customer[],daily:ReadonlyMap<number,DailyStatus>,visits:Visit[],day:string){
 validDate(day);const latest=latestVisits(visits.filter(v=>v.visited_on<=day)),rows=customers.flatMap(c=>{const d=daily.get(c.id),visit=latest.get(c.id);if(!d||d.balance<=0)return [];const due=d.short+d.arrears,follow=!!visit?.follow_up&&visit.follow_up<=day;if(due<=0&&!follow)return [];
 return [{...c,due,short:d.short,arrears:d.arrears,status:dailyLabel(d),received:d.received,visitToday:visit?.visited_on===day?outcomeLabels[visit.outcome]:null,followDue:follow}];});
 return rows.sort((a,b)=>Number(!!a.visitToday)-Number(!!b.visitToday)||Number(b.arrears>0)-Number(a.arrears>0)||b.due-a.due||a.id-b.id);
}
export function visitAlert(name:string,visit:Pick<Visit,'outcome'|'visited_on'>,named:boolean){
 const clean=Array.from(name.replace(/[\u0000-\u001f\u007f]/g,' ').trim()).slice(0,32).join('')||'Customer';
 return {title:'Collection visit recorded',body:(named?clean+' — ':'')+outcomeLabels[visit.outcome]+'. No payment was recorded by this visit. Open Utang Tracker.'};
}
