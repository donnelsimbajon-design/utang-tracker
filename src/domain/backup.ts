import {assertMoney,validDate} from './ledger';
import {outcomes,validateVisit,type Outcome} from './visits';
import {MAX_BACKUP_ROWS,MAX_PLAINTEXT_BYTES} from './backupLimits';
export {MAX_BACKUP_BYTES} from './backupLimits';

// The table and column names are constants, never taken from imported data.
export const backupTables={
 customers:['id','name','contact','created_at','collection_group'],
 debts:['id','customer_id','kind','description','total','created_on','frequency','schedule_mode'],
 debt_items:['id','debt_id','name','quantity','unit_price'],
 installments:['id','debt_id','due_date','amount'],
 payments:['id','debt_id','amount','paid_on','kind','note','created_at'],
 payment_reversals:['id','payment_id','reason','reversed_on','created_at'],
 collection_visits:['id','customer_id','visited_on','outcome','follow_up','note','created_at'],
 products:['id','name','unit_price','created_at']
} as const;
export type Table=keyof typeof backupTables;
export type Row=Record<string,string|number>;
export type Backup={format:'utang-ledger',version:4|5|6,tables:Record<Table,Row[]>};
export const tableNames=Object.keys(backupTables) as Table[];
export function backupColumns(t:Table,version:number):readonly string[]{return t==='customers'&&version===6?[...backupTables.customers,'purok','street','archived']:t==='customers'&&version===5?[...backupTables.customers,'purok','street']:backupTables[t];}

const numberFields=new Set(['id','customer_id','debt_id','payment_id','quantity','unit_price','total','amount']);
const moneyFields=new Set(['unit_price','total','amount']);
const dateFields=new Set(['created_on','paid_on','due_date','reversed_on','visited_on']);
const fail=():never=>{throw new Error('Backup is invalid or contains inconsistent ledger records.');};
const obj=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))return fail();return v as Record<string,unknown>;};
const n=(r:Row,k:string)=>Number(r[k]);
const str=(r:Row,k:string)=>String(r[k]);
export function validateBackup(input:unknown):Backup{
 const root=obj(input);if(root.format!=='utang-ledger'||(root.version!==1&&root.version!==2&&root.version!==3&&root.version!==4&&root.version!==5&&root.version!==6))throw new Error('Unsupported backup format.');
 const source=obj(root.tables);const tables={} as Record<Table,Row[]>;
 let count=0;
 for(const t of tableNames){
  const entries=((t==='collection_visits'&&(root.version===1||root.version===2))||(t==='products'&&root.version!==4&&root.version!==5&&root.version!==6))&&source[t]===undefined?[]:source[t];if(!Array.isArray(entries))return fail();count+=entries.length;if(count>MAX_BACKUP_ROWS)throw new Error('Ledger exceeds the supported backup row limit. Preserve existing records; do not delete data.');
  const ids=new Set<number>();
  tables[t]=entries.map(raw=>{
   const r=obj(raw);const row:Row={};
   for(const k of backupColumns(t,Number(root.version))){
    const v=k==='schedule_mode'&&root.version===1&&r[k]===undefined?(r.frequency==='unknown'?'legacy':'standard'):r[k];if(k==='archived'){if(v!==0&&v!==1)return fail();row[k]=v;}else if(numberFields.has(k)){
     if(typeof v!=='number'||!Number.isSafeInteger(v)||v<=0)return fail();
     if(moneyFields.has(k))assertMoney(v);
     row[k]=v;
    }else{
     if(typeof v!=='string'||v.length>MAX_PLAINTEXT_BYTES)return fail();
     if(k==='purok'&&v.length>120||k==='street'&&v.length>200)return fail();
     if(dateFields.has(k))validDate(v);
     if(k==='created_at'&&!Number.isFinite(Date.parse(v)))return fail();
     row[k]=v;
    }
   }
   const id=n(row,'id');if(ids.has(id))return fail();ids.add(id);return row;
  }).sort((a,b)=>n(a,'id')-n(b,'id'));
 }
 const customers=new Set(tables.customers.map(r=>n(r,'id')));
 for(const c of tables.customers)if(!str(c,'name').trim())return fail();
 const debts=new Map(tables.debts.map(r=>[n(r,'id'),r]));
 const payments=new Map(tables.payments.map(r=>[n(r,'id'),r]));
 const reversals=new Set<number>();
 const sum=(map:Map<number,number>,id:number,amount:number)=>{const next=(map.get(id)??0)+amount;assertMoney(next);map.set(id,next);};
 const itemSums=new Map<number,number>(),scheduled=new Map<number,number>(),down=new Map<number,number>(),paid=new Map<number,number>();
 const dates=new Set<string>();
 for(const r of tables.debts){
  if(!['standard','custom','legacy'].includes(str(r,'schedule_mode'))||(str(r,'schedule_mode')==='custom'&&str(r,'frequency')!=='once')||(str(r,'schedule_mode')==='legacy'&&!['once','unknown'].includes(str(r,'frequency')))||(str(r,'frequency')==='unknown'&&str(r,'schedule_mode')!=='legacy'))return fail();
  if(!customers.has(n(r,'customer_id'))||!['cash','item'].includes(str(r,'kind'))||!['daily','weekly','biweekly','every15days','kinsenas','monthly','once','unknown'].includes(str(r,'frequency')))return fail();
 }
 for(const r of tables.debt_items){const id=n(r,'debt_id');if(str(debts.get(id)??{},'kind')!=='item'||!str(r,'name').trim())return fail();sum(itemSums,id,n(r,'quantity')*n(r,'unit_price'));}
 for(const r of tables.installments){const id=n(r,'debt_id'),debt=debts.get(id),key=id+':'+str(r,'due_date');if(!debt||dates.has(key)||str(r,'due_date')<str(debt,'created_on'))return fail();dates.add(key);sum(scheduled,id,n(r,'amount'));}
 for(const r of tables.payment_reversals){const id=n(r,'payment_id'),p=payments.get(id);if(!p||str(p,'kind')!=='regular'||reversals.has(id)||!str(r,'reason').trim()||str(r,'reversed_on')<str(p,'paid_on'))return fail();reversals.add(id);}
 for(const r of tables.payments){const id=n(r,'debt_id'),debt=debts.get(id),kind=str(r,'kind');if(!debt||!['down','regular'].includes(kind)||str(r,'paid_on')<str(debt,'created_on'))return fail();if(kind==='down'){if(down.has(id))return fail();down.set(id,n(r,'amount'));}
  if(!reversals.has(n(r,'id')))sum(paid,id,n(r,'amount'));
 }
 for(const p of tables.products)if(!str(p,'name').trim()||str(p,'name').length>120)return fail();
 for(const r of tables.collection_visits){if(!customers.has(n(r,'customer_id'))||!outcomes.includes(str(r,'outcome') as Outcome))return fail();validateVisit(str(r,'visited_on'),str(r,'outcome') as Outcome,str(r,'follow_up'),str(r,'note'),str(r,'visited_on'));}
 for(const [id,r] of debts){const total=n(r,'total');if((str(r,'kind')==='item'&&(itemSums.get(id)??0)!==total)||(scheduled.get(id)??0)+(down.get(id)??0)!==total||(paid.get(id)??0)>total)return fail();}
 // Keep identical v4 fingerprints for ledgers with no new address fields. v5 is mandatory when addresses exist.
 const archivedIds=new Set(tables.customers.filter(c=>c.archived===1).map(c=>n(c,'id')));
 for(const [id,r] of debts)if(archivedIds.has(n(r,'customer_id'))&&(paid.get(id)??0)<n(r,'total'))return fail();
 const hasArchive=root.version===6&&archivedIds.size>0;
 if(hasArchive)return {format:'utang-ledger',version:6,tables};
 if(root.version===6)tables.customers=tables.customers.map(({archived,...row})=>row);
 const hasAddress=(root.version===5||root.version===6)&&tables.customers.some(c=>c.purok||c.street);
 if(!hasAddress)tables.customers=tables.customers.map(({purok,street,...row})=>row);
 return {format:'utang-ledger',version:hasAddress?5:4,tables};
}
