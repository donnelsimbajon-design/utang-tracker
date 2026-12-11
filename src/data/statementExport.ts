import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {File} from 'expo-file-system';
export async function sharePdf(html:string){
 if(!await Sharing.isAvailableAsync())throw new Error('File sharing is unavailable on this device.');
 const result=await Print.printToFileAsync({html});
 const file=new File(result.uri);
 try{if(!file.exists||file.size<=0)throw new Error('PDF could not be created.');await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Share ledger PDF'});}
 finally{try{if(file.exists)file.delete();}catch{/* best effort cache cleanup */}}
}
export async function printDocument(html:string){await Print.printAsync({html});}
export async function sharePng(uri:string){
 const file=new File(uri);
 try{if(!file.exists||file.size<=0)throw new Error('Image could not be created.');if(!await Sharing.isAvailableAsync())throw new Error('File sharing is unavailable on this device.');await Sharing.shareAsync(uri,{mimeType:'image/png',UTI:'public.png',dialogTitle:'Share balance summary'});}
 finally{try{if(file.exists)file.delete();}catch{/* best effort cache cleanup */}}
}
