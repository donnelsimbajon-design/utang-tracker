import * as Crypto from 'expo-crypto';
import {pbkdf2Async} from '@noble/hashes/pbkdf2';
import {sha256} from '@noble/hashes/sha256';
import {bytesToHex,hexToBytes,utf8ToBytes,bytesToUtf8} from '@noble/hashes/utils';
import {validateBackup,MAX_BACKUP_BYTES,tableNames,type Backup} from '../domain/backup';
import {assertBackupCapacity,MAX_PLAINTEXT_BYTES} from '../domain/backupLimits';
import {decodeCombined} from '../domain/backupEncoding';

const rounds=600000;
function passwordCheck(password:string){if(password.length<12||password.length>256)throw new Error('Use a backup passphrase of 12–256 characters.');}
async function keyFor(password:string,salt:Uint8Array){passwordCheck(password);const bytes=await pbkdf2Async(sha256,utf8ToBytes(password),salt,{c:rounds,dkLen:32,asyncTick:16});try{return await Crypto.AESEncryptionKey.import(bytes);}finally{bytes.fill(0);}}
export async function encryptBackup(backup:Backup,password:string){
 const normalized=validateBackup(backup);
 const plain=utf8ToBytes(JSON.stringify(normalized));
 try{
  assertBackupCapacity(tableNames.reduce((n,t)=>n+normalized.tables[t].length,0),plain.length);
  const salt=await Crypto.getRandomBytesAsync(16);
  const key=await keyFor(password,salt);
  const sealed=await Crypto.aesEncryptAsync(plain,key,{nonce:{length:12},tagLength:16});
  if(sealed.ivSize!==12||sealed.tagSize!==16)throw new Error('Unexpected backup encryption parameters.');
  const combined=await sealed.combined('base64');
  if(typeof combined!=='string')throw new Error('Backup encryption failed.');
  return JSON.stringify({format:'utang-encrypted',version:1,kdf:'PBKDF2-SHA256',rounds,salt:bytesToHex(salt),ciphertext:combined});
 }finally{plain.fill(0);}
}
export async function decryptBackup(text:string,password:string):Promise<Backup>{
 if(text.length>MAX_BACKUP_BYTES)throw new Error('Backup file is too large.');
 passwordCheck(password);
 let env:unknown;try{env=JSON.parse(text);}catch{throw new Error('This is not a recognized Utang Tracker backup.');}
 if(!env||typeof env!=='object')throw new Error('Invalid backup.');
 const e=env as Record<string,unknown>;
 if(e.format!=='utang-encrypted'||e.version!==1||e.kdf!=='PBKDF2-SHA256'||e.rounds!==rounds||typeof e.salt!=='string'||!/^[a-f0-9]{32}$/.test(e.salt)||typeof e.ciphertext!=='string'||e.ciphertext.length<40)throw new Error('Unsupported or invalid encrypted backup.');
 const combined=decodeCombined(e.ciphertext);
 const key=await keyFor(password,hexToBytes(e.salt));
 let plain:string|Uint8Array;try{plain=await Crypto.aesDecryptAsync(Crypto.AESSealedData.fromCombined(combined,{ivLength:12,tagLength:16}),key);}catch{throw new Error('Wrong passphrase or damaged backup file.');}
 if(typeof plain==='string')throw new Error('Unexpected backup encoding.');
 try{if(plain.length>MAX_PLAINTEXT_BYTES)throw new Error('Decrypted backup exceeds the supported size.');return validateBackup(JSON.parse(bytesToUtf8(plain)));}finally{plain.fill(0);}
}
