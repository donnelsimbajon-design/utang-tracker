import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import {File} from 'expo-file-system';
import {bytesToHex} from '@noble/hashes/utils';
import {parseKeyState,startDecision,initializationDecision,LEDGER_MARKER,type KeyState} from '../domain/databaseState';

const name='utang-encrypted-v1.db',legacyName='utang.db',keySlot='utang.database-key.v1';
const keyOptions={keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
function fileFor(name:string){const dir=SQLite.defaultDatabaseDirectory;return new File(dir.startsWith('file:')?dir:'file://'+dir,name);}
function exists(name:string){
 const main=fileFor(name).exists;
 if(!main&&(fileFor(name+'-wal').exists||fileFor(name+'-shm').exists||fileFor(name+'-journal').exists))throw new Error('Database files are incomplete. Preserve all existing files.');
 return main;
}
export function legacyLedgerRetained(){return fileFor(legacyName).exists;}
async function store(state:KeyState){await SecureStore.setItemAsync(keySlot,JSON.stringify(state),keyOptions);}
type Init=(db:SQLite.SQLiteDatabase)=>Promise<void>;
type Copy=(source:SQLite.SQLiteDatabase,target:SQLite.SQLiteDatabase)=>Promise<void>;
export async function openEncryptedLedger(initialize:Init,copy:Copy){
 let state=parseKeyState(await SecureStore.getItemAsync(keySlot,keyOptions));
 const encryptedExists=exists(name),legacyExists=exists(legacyName);
 const decision=startDecision(state,encryptedExists,legacyExists);
 if(decision==='create-key'){
  const random=await Crypto.getRandomBytesAsync(32);
  try{state={version:1,key:bytesToHex(random),phase:'pending',legacyRequired:legacyExists};await store(state);}finally{random.fill(0);}
 }
 if(!state)throw new Error('Could not load database key.');
 const db=await SQLite.openDatabaseAsync(name,{useNewConnection:true});
 try{
  const cipher=await db.getFirstAsync<{cipher_version:string}>('PRAGMA cipher_version');
  if(!cipher?.cipher_version)throw new Error('This build does not support SQLCipher. Install a compatible native build.');
  // SQLCipher PRAGMA accepts a literal, not a bound parameter. State validation
  // restricts the random key to exactly 64 lowercase hex characters.
  await db.execAsync("PRAGMA key = '"+state.key+"';");
  await db.getFirstAsync('SELECT count(*) FROM sqlite_master');
  const mark=await db.getFirstAsync<{application_id:number}>('PRAGMA application_id');
  if(!mark)throw new Error('Could not verify database initialization.');
  const next=initializationDecision(state,mark.application_id,legacyExists);
  await initialize(db);
  if(next==='migrate'||next==='initialize'){
   let source:SQLite.SQLiteDatabase|undefined;
   try{
    if(next==='migrate'){
     // Original is intentionally retained. Only compatible transactional schema
     // migrations are applied; no record is deleted or copied to a plaintext file.
     source=await SQLite.openDatabaseAsync(legacyName,{useNewConnection:true});
     await initialize(source);
    }
    await db.withTransactionAsync(async()=>{
     if(source)await copy(source,db);else await copyEmptyGuard(db);
     await db.execAsync('PRAGMA application_id='+LEDGER_MARKER+';');
    });
   }finally{if(source)await source.closeAsync();}
  }
  if(state.phase==='pending')await store({...state,phase:'ready'});
  return db;
 }catch(e){try{await db.closeAsync();}catch{}throw e;}
}
// A new database must not already contain a ledger before it is committed.
async function copyEmptyGuard(db:SQLite.SQLiteDatabase){
 const rows=await db.getFirstAsync<{n:number}>('SELECT (SELECT COUNT(*) FROM customers)+(SELECT COUNT(*) FROM debts)+(SELECT COUNT(*) FROM payments) AS n');
 if(rows?.n!==0)throw new Error('Uninitialized ledger contains records. Migration stopped.');
}
