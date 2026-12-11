import {validateBackup,tableNames,type Backup} from './backup';
export type BackupStamp={verifiedAt:string;fingerprint:string};
export function backupCanonical(input:unknown):string{
 const b=validateBackup(input);
 // Normalize legacy frequency as it is stored in the current database.
 const debts=b.tables.debts.map(r=>r.frequency==='unknown'?{...r,frequency:'once',schedule_mode:'legacy'}:r);
 return JSON.stringify({...b,tables:{...b.tables,debts}});
}
export function backupSummary(b:Backup){
 const corrected=new Set(b.tables.payment_reversals.map(r=>r.payment_id));
 return {customers:b.tables.customers.length,debts:b.tables.debts.length,payments:b.tables.payments.length,rows:tableNames.reduce((n,t)=>n+b.tables[t].length,0),outstanding:b.tables.debts.reduce((n,d)=>n+Number(d.total),0)-b.tables.payments.reduce((n,p)=>n+(corrected.has(p.id)?0:Number(p.amount)),0)};
}
export function parseBackupStamp(raw:string|null):BackupStamp|null{
 if(raw===null)return null;
 try{const v=JSON.parse(raw);if(typeof v?.verifiedAt!=='string'||!Number.isFinite(Date.parse(v.verifiedAt))||typeof v.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(v.fingerprint))return null;return {verifiedAt:v.verifiedAt,fingerprint:v.fingerprint};}catch{return null;}
}
export function backupState(stamp:BackupStamp|null,current:string|null){return current===null?'unknown':stamp===null?'unverified':stamp.fingerprint===current?'current':'changed';}
