import {File,Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {receiptCsv} from '../domain/csv';
import type {Snapshot} from './ledger';
export async function shareCollectionCsv(data:Snapshot,start:string,end:string){
 if(!await Sharing.isAvailableAsync())throw new Error('File sharing is unavailable on this device.');
 const content=receiptCsv(data.payments,data.debts,start,end);
 const file=new File(Paths.cache,'utang-collections-'+start+'-to-'+end+'-'+Date.now()+'.csv');
 try{file.create();file.write(content);await Sharing.shareAsync(file.uri,{mimeType:'text/csv',dialogTitle:'Share collection report'});}
 finally{try{if(file.exists)file.delete();}catch{/* cache cleanup is best effort */}}
}
