import * as SQLite from 'expo-sqlite';
import {allocate, assertMoney, itemTotal, schedule, today, validDate, type Frequency, type Item} from '../domain/ledger';
import {schema} from './schema';
export type Customer = {id:number;name:string;contact:string};
export type Debt = {id:number;customer_id:number;customer_name:string;kind:'cash'|'item';description:string;total:number;created_on:string;frequency:Frequency|'unknown';paid:number;regular_paid:number;balance:number};
export type Payment = {id:number;debt_id:number;amount:number;paid_on:string;kind:'down'|'regular';note:string};
type Due = {debt_id:number;due_date:string;amount:number};
let opening: Promise<SQLite.SQLiteDatabase> | undefined;
function db(){ return opening ??= (async()=>{ const d=await SQLite.openDatabaseAsync('utang.db'); await d.execAsync('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'); const version=await d.getFirstAsync<{user_version:number}>('PRAGMA user_version'); if ((version?.user_version??0)>2) throw new Error('Database belongs to a newer app version.'); if (!version?.user_version) await d.withTransactionAsync(async()=>{await d.execAsync(schema);}); else if(version.user_version===1) await d.withTransactionAsync(async()=>{await d.execAsync("ALTER TABLE debts ADD COLUMN frequency TEXT NOT NULL DEFAULT 'unknown'; PRAGMA user_version=2;");}); return d; })().catch(e=>{opening=undefined;throw e;}); }
// All access to the shared connection is serialized, including reads.
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(work:(d:SQLite.SQLiteDatabase)=>Promise<T>):Promise<T>{const next=tail.then(async()=>work(await db()));tail=next.catch(()=>undefined);return next;}
export const addCustomer=(name:string,contact:string)=>serial(async d=>{if(!name.trim())throw new Error('Customer name is required.'); await d.runAsync('INSERT INTO customers(name,contact,created_at) VALUES(?,?,?)',name.trim(),contact.trim(),new Date().toISOString());});
export type NewDebt = {customerId:number;kind:'cash'|'item';description:string;cash:number;items:Item[];down:number;installment:number;first:string;frequency:Frequency};
export const addDebt=(v:NewDebt)=>serial(async d=>{
  const total=v.kind==='cash'?v.cash:itemTotal(v.items); const date=today(); if(v.first<date)throw new Error('First due date cannot be before today.');
  const plan=schedule(total,v.down,v.installment,v.first,v.frequency);
  await d.withTransactionAsync(async()=>{
    const r=await d.runAsync('INSERT INTO debts(customer_id,kind,description,total,created_on,frequency) VALUES(?,?,?,?,?,?)',v.customerId,v.kind,v.description.trim()|| (v.kind==='cash'?'Cash utang':v.items.map(i=>i.name).join(', ')),total,date,v.frequency);
    const id=r.lastInsertRowId;
    if(v.kind==='item')for(const i of v.items)await d.runAsync('INSERT INTO debt_items(debt_id,name,quantity,unit_price) VALUES(?,?,?,?)',id,i.name.trim(),i.quantity,i.price);
    for(const i of plan)await d.runAsync('INSERT INTO installments(debt_id,due_date,amount) VALUES(?,?,?)',id,i.dueDate,i.amount);
    if(v.down)await d.runAsync('INSERT INTO payments(debt_id,amount,paid_on,kind,created_at) VALUES(?,?,?,?,?)',id,v.down,date,'down',new Date().toISOString());
  });
});
export const recordPayment=(id:number,amount:number,date:string,note:string)=>serial(async d=>{
  assertMoney(amount);validDate(date);if(!amount||date>today())throw new Error('Enter a positive payment and a date no later than today.');
  await d.withTransactionAsync(async()=>{
    const debt=await d.getFirstAsync<Debt>('SELECT * FROM debt_balances WHERE id=?',id);
    if(!debt||amount>debt.balance||date<debt.created_on)throw new Error('Invalid payment date or amount exceeds remaining balance.');
    await d.runAsync('INSERT INTO payments(debt_id,amount,paid_on,kind,note,created_at) VALUES(?,?,?,?,?,?)',id,amount,date,'regular',note.trim(),new Date().toISOString());
  });
});
export const snapshot=()=>serial(async d=>{
  const customers=await d.getAllAsync<Customer>('SELECT * FROM customers ORDER BY name,id');
  const debts=await d.getAllAsync<Debt>('SELECT * FROM debt_balances ORDER BY id DESC');
  const payments=await d.getAllAsync<Payment>('SELECT * FROM payments ORDER BY paid_on DESC,id DESC');
  const dues=await d.getAllAsync<Due>('SELECT debt_id,due_date,amount FROM installments ORDER BY due_date,id');
  const items=await d.getAllAsync<{debt_id:number;name:string;quantity:number;unit_price:number}>('SELECT debt_id,name,quantity,unit_price FROM debt_items ORDER BY id');
  const todayDate=today();
  const byDebt=new Map<number,Due[]>(); for(const due of dues){const rows=byDebt.get(due.debt_id); if(rows)rows.push(due);else byDebt.set(due.debt_id,[due]);}
  const collections=debts.flatMap(debt=>allocate((byDebt.get(debt.id)??[]).map(i=>({dueDate:i.due_date,amount:i.amount})),debt.regular_paid,todayDate).map(i=>({...i,debtId:debt.id,customer:debt.customer_name,description:debt.description,frequency:debt.frequency}))).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  return {customers,debts,payments,collections,items};
});
export type Snapshot=Awaited<ReturnType<typeof snapshot>>;
