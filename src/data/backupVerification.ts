import * as SecureStore from 'expo-secure-store';
import {sha256} from '@noble/hashes/sha256';
import {bytesToHex,utf8ToBytes} from '@noble/hashes/utils';
import {backupCanonical,parseBackupStamp,type BackupStamp} from '../domain/backupStatus';
const key='utang.backup-verification.v1';
export const fingerprint=(input:unknown)=>bytesToHex(sha256(utf8ToBytes(backupCanonical(input))));
export const readStamp=async()=>parseBackupStamp(await SecureStore.getItemAsync(key));
export const saveStamp=async(stamp:BackupStamp)=>{await SecureStore.setItemAsync(key,JSON.stringify(stamp));};
