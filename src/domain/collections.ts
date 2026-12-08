export type DueRow={debtId:number;dueDate:string;balance:number};
export function groupCollections<T extends DueRow>(rows:T[],asOf:string,filter:'Due now'|'Due today'|'Overdue'|'Upcoming'|'All'){
 const grouped=new Map<number,{first:T;amount:number;count:number}>();
 for(const row of rows){
  if(row.balance<=0)continue;
  if(filter==='Due now'&&row.dueDate>asOf||filter==='Due today'&&row.dueDate!==asOf||filter==='Overdue'&&row.dueDate>=asOf||filter==='Upcoming'&&row.dueDate<=asOf)continue;
  const group=grouped.get(row.debtId);
  if(group){group.amount+=row.balance;group.count++;if(row.dueDate<group.first.dueDate)group.first=row;}
  else grouped.set(row.debtId,{first:row,amount:row.balance,count:1});
 }
 return [...grouped.values()].sort((a,b)=>a.first.dueDate.localeCompare(b.first.dueDate)||a.first.debtId-b.first.debtId);
}
