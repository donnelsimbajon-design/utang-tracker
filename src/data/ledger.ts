import * as SQLite from 'expo-sqlite';
import {openEncryptedLedger,legacyLedgerRetained} from './encryptedDatabase';
import {loanTotal,loanDescription,loanSchedule} from '../domain/loanTerms';
import {allocate, assertMoney, itemTotal, schedule, customSchedule, today, validDate, validateOrigination, type Frequency, type Item, type Installment} from '../domain/ledger';
import {schema,migration3,migration4,migration5,migration6,migration7,migration8,migration9,migration10,migration11} from './schema';
import {validateVisit,type Visit,type Outcome} from '../domain/visits';
import {productFields,parseCustomerBatch,type Product} from '../domain/catalog';
import {overviewSql,paymentPageSql} from './queries';
import {backupColumns,tableNames,validateBackup,type Backup,type Row,type Table} from '../domain/backup';
import {backupCanonical} from '../domain/backupStatus';
import {boundedText,debtDescription,textLimits,assertBackupCapacity} from '../domain/backupLimits';
export type Customer = {id:number;name:string;contact:string;collection_group:string;purok?:string;street?:string;archived?:number};
export type Debt = {id:number;customer_id:number;customer_name:string;kind:'cash'|'item';description:string;total:number;created_on:string;frequency:Frequency|'unknown';paid:number;regular_paid:number;balance:number};
export type Payment = {id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';note:string;reversed_on:string|null;reversal_reason:string|null};
type Due = {debt_id:number;due_date:string;amount:number};
let opening: Promise<SQLite.SQLiteDatabase> | undefined;
async function initializeSchema(d:SQLite.SQLiteDatabase){await d.execAsync('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'); const version=await d.getFirstAsync<{user_version:number}>('PRAGMA user_version');if ((version?.user_version??0)>11)throw new Error('Database belongs to a newer app version.');const v=version?.user_version??0;if(v<11)await d.withTransactionAsync(async()=>{if(v===0)await d.execAsync(schema);else if(v===1)await d.execAsync("ALTER TABLE debts ADD COLUMN frequency TEXT NOT NULL DEFAULT 'unknown'; PRAGMA user_version=2;");if(v<3)await d.execAsync(migration3);if(v<4)await d.execAsync(migration4);if(v<5)await d.execAsync(migration5);if(v<6)await d.execAsync(migration6);if(v<7)await d.execAsync(migration7);if(v<8)await d.execAsync(migration8);if(v<9)await d.execAsync(migration9);if(v<10)await d.execAsync(migration10);await d.execAsync(migration11);});}
function db(){return opening??=openEncryptedLedger(initializeSchema,copyLegacy).catch(e=>{opening=undefined;throw e;});}
// All access to the shared connection is serialized, including reads.
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(work:(d:SQLite.SQLiteDatabase)=>Promise<T>):Promise<T>{const next=tail.then(async()=>work(await db()));tail=next.catch(()=>undefined);return next;}
function customerFields(name:string,contact:string,group:string){const n=name.trim(),c=contact.trim(),g=group.trim().replace(/\s+/g,' ');if(!n||n.length>120||c.length>120||g.length>80)throw new Error('Enter a customer name (up to 120 characters) and a group (up to 80).');return [n,c,g] as const;}
export const addCustomer=(name:string,contact:string,group='',purok='',street='')=>serial(async d=>{const [n,c,g]=customerFields(name,contact,group);await d.runAsync('INSERT INTO customers(name,contact,collection_group,purok,street,created_at) VALUES(?,?,?,?,?,?)',n,c,g,boundedText(purok,'Purok / Sitio',120),boundedText(street,'Street / House number',200),new Date().toISOString());});
export const updateCustomer=(id:number,name:string,contact:string,group:string,purok='',street='')=>serial(async d=>{const [n,c,g]=customerFields(name,contact,group);const result=await d.runAsync('UPDATE customers SET name=?,contact=?,collection_group=?,purok=?,street=? WHERE id=?',n,c,g,boundedText(purok,'Purok / Sitio',120),boundedText(street,'Street / House number',200),id);if(result.changes!==1)throw new Error('Customer not found.');});
// Removal is reversible and must never hide an outstanding balance or destroy history.
export const archiveCustomers=(ids:readonly number[],archive=true)=>serial(async d=>{
 const unique=[...new Set(ids)];
 if(!unique.length||unique.some(id=>!Number.isSafeInteger(id)||id<=0))throw new Error('Select valid customers.');
 await d.withTransactionAsync(async()=>{
  for(const id of unique){
   const customer=await d.getFirstAsync<Customer>('SELECT * FROM customers WHERE id=?',id);
   if(!customer)throw new Error('Customer list changed. Review the selection.');
   const balance=await d.getFirstAsync<{n:number}>('SELECT COALESCE(SUM(balance),0) AS n FROM debt_balances WHERE customer_id=?',id);
   if(archive&&(balance?.n??0)>0)throw new Error(customer.name+' still has an outstanding balance. No customers were removed.');
   await d.runAsync('UPDATE customers SET archived=? WHERE id=?',archive?1:0,id);
  }
 });
});
export const saveProduct=(id:number|undefined,name:string,price:number)=>serial(async d=>{
 const p=productFields(name,price);
 if(id===undefined)await d.runAsync('INSERT INTO products(name,unit_price,created_at) VALUES(?,?,?)',p.name,p.unit_price,new Date().toISOString());
 else{const result=await d.runAsync('UPDATE products SET name=?,unit_price=? WHERE id=?',p.name,p.unit_price,id);if(result.changes!==1)throw new Error('Product not found.');}
});
export const importCustomers=(text:string,expected:number)=>serial(async d=>{
 let added=0;
 await d.withTransactionAsync(async()=>{
  const existing=await d.getAllAsync<Customer>('SELECT * FROM customers');
  const batch=parseCustomerBatch(text,existing);if(batch.rows.length!==expected)throw new Error('Customer list changed. Review the import again.');
  for(const row of batch.rows){const [n,c,g]=customerFields(row.name,row.contact,row.collection_group);await d.runAsync('INSERT INTO customers(name,contact,collection_group,purok,street,created_at) VALUES(?,?,?,?,?,?)',n,c,g,boundedText(row.purok??'','Purok / Sitio',120),boundedText(row.street??'','Street / House number',200),new Date().toISOString());added++;}
 });
 return added;
});
export type NewDebt = {customerId:number;kind:'cash'|'item';description:string;cash:number;items:Item[];down:number;installment:number;first:string;frequency:Frequency;custom?:Installment[];createdOn?:string;interestRate?:string;weekdaysOnly?:boolean};
export const addDebt=(v:NewDebt)=>serial(async d=>{
  const terms=loanTotal(v.kind,v.cash,v.items,v.interestRate),total=terms.total;
  const description=loanDescription(v.description,v.kind,v.items,terms,v.interestRate,v.weekdaysOnly);
  const date=validateOrigination(v.createdOn??today(),today());
  const {rows:plan,storageFrequency}=loanSchedule(total,v.down,v.installment,v.first,v.frequency,date,v.custom,v.weekdaysOnly);
  await d.withTransactionAsync(async()=>{
    const owner=await d.getFirstAsync<Customer>('SELECT * FROM customers WHERE id=?',v.customerId);if(!owner||owner.archived)throw new Error('Restore the removed customer before adding an utang.');
    const r=await d.runAsync('INSERT INTO debts(customer_id,kind,description,total,created_on,frequency,schedule_mode) VALUES(?,?,?,?,?,?,?)',v.customerId,v.kind,description,total,date,storageFrequency==='custom'?'once':storageFrequency,storageFrequency==='custom'?'custom':'standard');
    const id=r.lastInsertRowId;
    if(v.kind==='item')for(const i of v.items)await d.runAsync('INSERT INTO debt_items(debt_id,name,quantity,unit_price) VALUES(?,?,?,?)',id,i.name.trim(),i.quantity,i.price);
    for(const i of plan)await d.runAsync('INSERT INTO installments(debt_id,due_date,amount) VALUES(?,?,?)',id,i.dueDate,i.amount);
    if(v.down)await d.runAsync('INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(?,?,?,?,?)',id,v.down,date,'down',new Date().toISOString());
  });
});
export const recordPayment=(id:number,amount:number,date:string,note:string,token:string,replacePaymentId?:number)=>serial(async d=>{
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(token))throw new Error('Invalid payment confirmation. Review again.');
  const cleanNote=boundedText(note,'Payment note',textLimits.storedNote);
  assertMoney(amount);validDate(date);if(!amount)throw new Error('Enter a positive payment.');
  let paymentId=0;
  await d.withTransactionAsync(async()=>{
    const prior=await d.getFirstAsync<{id:number;debt_id:number;amount:number;paid_on:string;note:string}>('SELECT p.id,p.debt_id,p.amount,p.paid_on,p.note FROM payment_intents i JOIN payments p ON p.id=i.payment_id WHERE i.token=?',token);
    if(prior){if(prior.debt_id!==id||prior.amount!==amount||prior.paid_on!==date||prior.note!==cleanNote)throw new Error('Payment confirmation does not match the saved receipt.');paymentId=prior.id;return;}
    if(await d.getFirstAsync('SELECT payment_id FROM payment_intents WHERE acknowledged=0'))throw new Error('A payment was already saved. Review its receipt before recording another hulog.');
    if(date>today())throw new Error('Payment date cannot be in the future.');
    const debt=await d.getFirstAsync<Debt>('SELECT * FROM debt_balances WHERE id=?',id);
    if(!debt||date<debt.created_on)throw new Error('Invalid payment date or debt.');
    // Enforce one active regular collection per customer per Philippine calendar date.
    // Historic duplicate rows are never consolidated or deleted automatically.
    const daily=await d.getAllAsync<{id:number;debt_id:number;amount:number;note:string}>(
      "SELECT p.id,p.debt_id,p.amount,p.note FROM active_payments p JOIN debts b ON b.id=p.debt_id WHERE b.customer_id=? AND p.paid_on=? AND p.kind='regular' ORDER BY p.id",debt.customer_id,date);
    if(daily.length>1)throw new Error('Multiple historical hulog entries exist for this date. Review the original receipts and correct them individually before editing.');
    const existing=daily[0];
    if(existing&&(existing.id!==replacePaymentId||existing.debt_id!==id))throw new Error('A hulog is already recorded for this customer on this date. Open that payment to edit it instead.');
    if(replacePaymentId!==undefined&&!existing)throw new Error('The payment changed. Reopen the customer before editing.');
    if(amount>debt.balance+(existing?.amount??0))throw new Error('Amount exceeds remaining balance.');
    if(existing){
      // Preserve the original immutable receipt; reversal and replacement are atomic.
      await d.runAsync('INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(?,?,?,?)',existing.id,'Edited daily hulog',today(),new Date().toISOString());
    }
    const result=await d.runAsync('INSERT INTO payments(debt_id,amount,paid_on,kind,note,created_at) VALUES(?,?,?,?,?,?)',id,amount,date,'regular',cleanNote,new Date().toISOString());paymentId=result.lastInsertRowId;
    if(existing)await d.runAsync('UPDATE customers SET archived=0 WHERE id=?',debt.customer_id);
    await d.runAsync('INSERT INTO payment_intents(token,payment_id) VALUES(?,?)',token,paymentId);
  });
  return paymentId;
});
export const acknowledgePayment=(id:number)=>serial(async d=>{await d.runAsync('UPDATE payment_intents SET acknowledged=1 WHERE payment_id=? AND acknowledged=0',id);});
export const reversePayment=(paymentId:number,reason:string)=>serial(async d=>{
 const clean=reason.trim();if(!clean||clean.length>500)throw new Error('Enter a correction reason (1–500 characters).');
 await d.withTransactionAsync(async()=>{
   const p=await d.getFirstAsync<{kind:string;paid_on:string}>('SELECT kind,paid_on FROM active_payments WHERE id=?',paymentId);
   if(!p||p.kind!=='regular')throw new Error('This payment cannot be corrected or is already reversed.');
   const date=today();if(date<p.paid_on)throw new Error('Check the device date before correcting this payment.');
   await d.runAsync('INSERT INTO payment_reversals(payment_id,reason,reversed_on,created_at) VALUES(?,?,?,?)',paymentId,clean,date,new Date().toISOString());
   await d.runAsync('UPDATE customers SET archived=0 WHERE id=(SELECT b.customer_id FROM debts b JOIN payments p ON p.debt_id=b.id WHERE p.id=?)',paymentId);
 });
});
export type Overview={outstanding:number;due_now:number;due_debts:number;due_customers:number;collected_today:number};
export type HistoryCursor={paid_on:string;id:number};
export const paymentHistoryPage=(debtId:number,cursor:HistoryCursor|null=null)=>serial(async d=>{
 const rows=await d.getAllAsync<Payment>(paymentPageSql,debtId,cursor?.paid_on??null,cursor?.paid_on??null,cursor?.paid_on??null,cursor?.id??0,26);
 const entries=rows.slice(0,25);const last=entries.at(-1);
 return {entries,next:rows.length>25&&last?{paid_on:last.paid_on,id:last.id}:null};
});
export const recordVisit=(customerId:number,visited:string,outcome:Outcome,followUp:string,note:string)=>serial(async d=>{
 const v=validateVisit(visited,outcome,followUp,note,today());
 const r=await d.runAsync('INSERT INTO collection_visits(customer_id,visited_on,outcome,follow_up,note,created_at) VALUES(?,?,?,?,?,?)',customerId,v.visited_on,v.outcome,v.follow_up,v.note,new Date().toISOString());return r.lastInsertRowId;
});
export const visitHistory=(customerId:number,cursor:{visited_on:string;id:number}|null=null)=>serial(async d=>{
 const rows=await d.getAllAsync<Visit>('SELECT * FROM collection_visits WHERE customer_id=? AND (? IS NULL OR visited_on<? OR (visited_on=? AND id<?)) ORDER BY visited_on DESC,id DESC LIMIT 26',customerId,cursor?.visited_on??null,cursor?.visited_on??null,cursor?.visited_on??null,cursor?.id??0);
 const entries=rows.slice(0,25),last=entries.at(-1);
 return {entries,next:rows.length>25&&last?{visited_on:last.visited_on,id:last.id}:null};
});
export const checkLedger=()=>serial(async d=>{
 const check=await d.getFirstAsync<{quick_check:string}>('PRAGMA quick_check');
 if(check?.quick_check!=='ok'||(await d.getAllAsync('PRAGMA foreign_key_check')).length)throw new Error('Ledger integrity check failed. Preserve your records and verified backup.');
 await readLogical(d);
 const cipher=await d.getFirstAsync<{cipher_version:string}>('PRAGMA cipher_version');if(!cipher?.cipher_version)throw new Error('SQLCipher unavailable.');
});
export const snapshot=()=>serial(async d=>{
  const customers=await d.getAllAsync<Customer>('SELECT * FROM customers ORDER BY name,id');
  const stored=await d.getAllAsync<Debt&{schedule_mode:string}>('SELECT * FROM debt_balances ORDER BY id DESC');
  const debts:Debt[]=stored.map(x=>({...x,frequency:x.schedule_mode==='custom'?'custom':x.schedule_mode==='legacy'?'unknown':x.frequency}));
  const payments=await d.getAllAsync<Payment>('SELECT p.*, r.reversed_on, r.reason AS reversal_reason FROM payments p LEFT JOIN payment_reversals r ON r.payment_id=p.id ORDER BY p.paid_on DESC,p.id DESC');
  const dues=await d.getAllAsync<Due>('SELECT debt_id,due_date,amount FROM installments ORDER BY due_date,id');
  const items=await d.getAllAsync<{debt_id:number;name:string;quantity:number;unit_price:number}>('SELECT debt_id,name,quantity,unit_price FROM debt_items ORDER BY id');
  const todayDate=today();
  const byDebt=new Map<number,Due[]>(); for(const due of dues){const rows=byDebt.get(due.debt_id); if(rows)rows.push(due);else byDebt.set(due.debt_id,[due]);}
  const collections=debts.flatMap(debt=>allocate((byDebt.get(debt.id)??[]).map(i=>({dueDate:i.due_date,amount:i.amount})),debt.regular_paid,todayDate).map(i=>({...i,debtId:debt.id,customer:debt.customer_name,description:debt.description,frequency:debt.frequency}))).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const overview=await d.getFirstAsync<Overview>(overviewSql,todayDate,todayDate);
  if(!overview)throw new Error('Could not read dashboard totals.');
  const visits=await d.getAllAsync<Visit>('SELECT v.* FROM collection_visits v WHERE v.id=(SELECT x.id FROM collection_visits x WHERE x.customer_id=v.customer_id ORDER BY x.visited_on DESC,x.id DESC LIMIT 1)');
  const products=await d.getAllAsync<Product>('SELECT * FROM products ORDER BY name COLLATE NOCASE,id');
  const unacknowledged=await d.getFirstAsync<{payment_id:number}>('SELECT payment_id FROM payment_intents WHERE acknowledged=0');
  return {customers,debts,payments,collections,items,overview,visits,products,pendingReceiptId:unacknowledged?.payment_id??null,legacyRetained:legacyLedgerRetained()};
});
export type Snapshot=Awaited<ReturnType<typeof snapshot>>;

// Export logical rows, not a live WAL-mode database file.
async function readLogical(d:SQLite.SQLiteDatabase){
 const tables={} as Backup['tables'];
 for(const t of tableNames)tables[t]=await d.getAllAsync<Row>('SELECT '+backupColumns(t,6).join(',')+' FROM '+t+' ORDER BY id');
 return validateBackup({format:'utang-ledger',version:6,tables});
}
export const exportLedger=()=>serial(async d=>{
 let backup:Backup|undefined;
 await d.withTransactionAsync(async()=>{let rows=0;for(const t of tableNames){const count=await d.getFirstAsync<{n:number}>('SELECT COUNT(*) AS n FROM '+t);if(!count)throw new Error('Could not count backup records.');rows+=count.n;}assertBackupCapacity(rows,0);backup=await readLogical(d);});
 if(!backup)throw new Error('Could not read ledger.');return backup;
});
async function insertLogical(d:SQLite.SQLiteDatabase,backup:Backup){
 for(const t of tableNames){const result=await d.getFirstAsync<{n:number}>('SELECT COUNT(*) AS n FROM '+t);if(result?.n!==0)throw new Error('Restore is only allowed in an empty ledger. Existing records were not changed.');}
 const insert=async(t:Table,row:Row)=>{
  const cols=backupColumns(t,backup.version);const values=cols.map(c=>{const v=row[c];if(v===undefined)throw new Error('Missing backup field.');return v;});
  await d.runAsync('INSERT INTO '+t+'('+cols.join(',')+') VALUES('+cols.map(()=>'?').join(',')+')',...values);
 };
 for(const t of ['customers','debts','debt_items','installments'] as const)for(const row of backup.tables[t])await insert(t,t==='debts'&&row.frequency==='unknown'?{...row,frequency:'once',schedule_mode:'legacy'}:row);
 const reversed=new Map(backup.tables.payment_reversals.map(row=>[row.payment_id,row]));
 for(const row of backup.tables.payments){await insert('payments',row);const reversal=reversed.get(row.id);if(reversal)await insert('payment_reversals',reversal);}
 for(const row of backup.tables.collection_visits)await insert('collection_visits',row);
 for(const row of backup.tables.products)await insert('products',row);
 const problems=await d.getAllAsync('PRAGMA foreign_key_check');if(problems.length)throw new Error('Backup has invalid references.');
 const integrity=await d.getFirstAsync<{quick_check:string}>('PRAGMA quick_check');if(integrity?.quick_check!=='ok')throw new Error('Database integrity check failed.');
}
async function copyLegacy(source:SQLite.SQLiteDatabase,target:SQLite.SQLiteDatabase){
 let original:Backup|undefined;
 await source.withTransactionAsync(async()=>{original=await readLogical(source);});
 if(!original)throw new Error('Original ledger could not be validated.');
 await insertLogical(target,original);
 const expected={...original,tables:{...original.tables,debts:original.tables.debts.map(r=>r.frequency==='unknown'?{...r,frequency:'once',schedule_mode:'legacy'}:r)}};
 const actual=await readLogical(target);
 if(JSON.stringify(expected)!==JSON.stringify(actual))throw new Error('Migrated ledger does not match original records.');
}
export const restoreLedger=(input:unknown)=>serial(async d=>{
 const backup=validateBackup(input);
 await d.withTransactionAsync(async()=>{await insertLogical(d,backup);const restored=await readLogical(d);if(backupCanonical(restored)!==backupCanonical(backup))throw new Error('Restored records do not match the backup. No changes were committed.');});
});
