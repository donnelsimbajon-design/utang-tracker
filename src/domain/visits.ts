import {validDate} from './ledger';
export const outcomes=['not_home','no_payment','promised','contacted'] as const;
export type Outcome=typeof outcomes[number];
export const outcomeLabels:Record<Outcome,string>={not_home:'Not home',no_payment:'No payment received',promised:'Promised to pay',contacted:'Contacted / follow-up'};
export type Visit={id:number;customer_id:number;visited_on:string;outcome:Outcome;follow_up:string;note:string;created_at:string};
export function validateVisit(visited:string,outcome:Outcome,followUp:string,note:string,asOf:string){
 validDate(visited);validDate(asOf);
 if(visited>asOf||!outcomes.includes(outcome))throw new Error('Choose a valid outcome and visit date no later than today.');
 if(followUp){validDate(followUp);if(followUp<visited)throw new Error('Follow-up cannot be before the visit.');}
 if(outcome==='promised'&&!followUp)throw new Error('Choose the promised payment date.');
 if(note.length>500)throw new Error('Keep notes within 500 characters.');
 return {visited_on:visited,outcome,follow_up:followUp,note:note.trim()};
}
// Only the newest visit by date and ID controls the next follow-up.
export function latestVisits(visits:Visit[]){
 const latest=new Map<number,Visit>();
 for(const v of visits){const old=latest.get(v.customer_id);if(!old||v.visited_on>old.visited_on||(v.visited_on===old.visited_on&&v.id>old.id))latest.set(v.customer_id,v);}
 return latest;
}
export function followUps(visits:Visit[],balances:Map<number,number>,day:string){
 validDate(day);
 return [...latestVisits(visits).values()].filter(v=>v.follow_up&&v.follow_up<=day&&(balances.get(v.customer_id)??0)>0).sort((a,b)=>a.follow_up.localeCompare(b.follow_up)||a.customer_id-b.customer_id);
}
