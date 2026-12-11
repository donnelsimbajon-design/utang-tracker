import {Platform} from 'react-native';
import {GoogleSignin,isSuccessResponse} from '@react-native-google-signin/google-signin';
import * as SecureStore from 'expo-secure-store';
import {getRandomBytesAsync} from 'expo-crypto';
import {bytesToHex} from '@noble/hashes/utils';
import {sheetsReport,cellValue,reportMatches,titles} from '../domain/sheetsReport';
import {exportLedger} from './ledger';
import {fingerprint} from './backupVerification';
import {today} from '../domain/ledger';
const scope='https://www.googleapis.com/auth/drive.file';
const key='utang.sheets.link.v1';
const identityKey='utang.sheets.install.v1';
// Android pilot only. Enable ONLY for a registered package/certificate in a configured build.
export const sheetsEnabled=Platform.OS==='android'&&process.env.EXPO_PUBLIC_GOOGLE_SHEETS_ENABLED==='true';
type Link={accountId:string;email:string;fileId:string;marker:string;lastSync:string|null;fingerprint:string|null};
let configured=false;
function configure(){if(!sheetsEnabled)throw new Error('Google connection is not configured for this build.');if(!configured){GoogleSignin.configure({scopes:[scope],offlineAccess:false});configured=true;}}
export async function readLink():Promise<Link|null>{
 const raw=await SecureStore.getItemAsync(key);if(raw===null)return null;
 const x=JSON.parse(raw);if(!x||typeof x.accountId!=='string'||typeof x.email!=='string'||typeof x.fileId!=='string'||! /^[\w-]+$/.test(x.fileId)||typeof x.marker!=='string'||! /^[a-f0-9]{32}$/.test(x.marker)||!(x.lastSync===null||typeof x.lastSync==='string')||!(x.fingerprint===null||typeof x.fingerprint==='string'))throw new Error('Saved Google connection is invalid. Disconnect before reconnecting.');
 return x;
}
const saveLink=(x:Link)=>SecureStore.setItemAsync(key,JSON.stringify(x));
async function marker(){const prior=await SecureStore.getItemAsync(identityKey);if(prior&&/^[a-f0-9]{32}$/.test(prior))return prior;const next=bytesToHex(await getRandomBytesAsync(16));await SecureStore.setItemAsync(identityKey,next);return next;}
async function request<T>(token:string,url:string,method='GET',body?:unknown):Promise<T>{
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),30000);
 try{const res=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal});
 if(!res.ok)throw new Error('Google request failed ('+res.status+'). No sync success was recorded. Check internet, permissions and configuration.');
 return await res.json() as T;}finally{clearTimeout(timer);}
}
const drive='https://www.googleapis.com/drive/v3/files',sheets='https://sheets.googleapis.com/v4/spreadsheets';
type FileInfo={id:string;mimeType?:string;appProperties?:Record<string,string>;trashed?:boolean;ownedByMe?:boolean;permissions?:{role:string;type:string}[]};
async function verifyFile(token:string,link:Link){const file=await request<FileInfo>(token,drive+'/'+encodeURIComponent(link.fileId)+'?fields=id,mimeType,appProperties,trashed,ownedByMe,permissions(role,type)');
 if(file.id!==link.fileId||file.trashed||file.mimeType!=='application/vnd.google-apps.spreadsheet'||file.appProperties?.utangMarker!==link.marker||file.ownedByMe!==true||!file.permissions?.length||file.permissions.some(p=>p.role!=='owner'||p.type!=='user'))throw new Error('The spreadsheet is not a private, app-created file. No records were uploaded.');}
export async function connectSheets():Promise<Link|null>{
 configure();await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog:true});
 const result=await GoogleSignin.signIn();if(!isSuccessResponse(result))return null;
 if(!result.data.scopes.includes(scope))throw new Error('Google file permission was not granted.');
 const prior=await readLink();if(prior&&prior.accountId!==result.data.user.id)throw new Error('Disconnect the previous Google account before linking another one.');
 if(prior)return prior;
 const token=(await GoogleSignin.getTokens()).accessToken;
 const tag=await marker();
 const q=encodeURIComponent("trashed = false and appProperties has { key='utangMarker' and value='"+tag+"' }");
 const existing=await request<{files:FileInfo[];nextPageToken?:string}>(token,drive+'?q='+q+'&fields=nextPageToken,files(id)&pageSize=100');
 if(existing.nextPageToken||existing.files.length>1)throw new Error('Multiple managed files found. Resolve them before connecting.');
 const file=existing.files[0]??await request<FileInfo>(token,drive+'?fields=id','POST',{name:'Utang Tracker Records',mimeType:'application/vnd.google-apps.spreadsheet',appProperties:{utangMarker:tag}});
 const link:Link={accountId:result.data.user.id,email:result.data.user.email,fileId:file.id,marker:tag,lastSync:null,fingerprint:null};
 await verifyFile(token,link);await saveLink(link);return link;
}
type TabProps={sheetId:number;title:string;gridProperties?:{rowCount:number;columnCount:number}};
type Metadata={sheets:{properties:TabProps}[]};
export async function syncSheets(link:Link):Promise<Link>{
 configure();const auth=await GoogleSignin.signInSilently();if(!isSuccessResponse(auth)||auth.data.user.id!==link.accountId||!auth.data.scopes.includes(scope))throw new Error('Reconnect the linked Google account before syncing.');
 const token=(await GoogleSignin.getTokens()).accessToken;
 await verifyFile(token,link);
 const ledger=await exportLedger(),date=new Date().toISOString(),day=today(),tabs=sheetsReport(ledger,day,date);
 const url=sheets+'/'+encodeURIComponent(link.fileId);
 const meta=await request<Metadata>(token,url+'?fields=sheets(properties(sheetId,title,gridProperties))');
 const old=meta.sheets.map(x=>x.properties);
 const initial=old.length===1&&old[0]?.title==='Sheet1'&&link.lastSync===null;
 if(!initial&&(old.length!==titles.length||!titles.every(t=>old.some(x=>x.title===t))))throw new Error('Managed sheet tabs were changed. No data was overwritten.');
 const requests:unknown[]=[];
 for(let i=0;i<tabs.length;i++){const tab=tabs[i]!,cols=tab.rows[0]!.length,rows=Math.max(1,tab.rows.length);
 const previous=old.find(x=>x.title===tab.title),id=previous?.sheetId??(1000+i);
 if(!previous)requests.push({addSheet:{properties:{sheetId:id,title:tab.title,gridProperties:{rowCount:rows,columnCount:cols,frozenRowCount:1}}}});
 else requests.push({updateSheetProperties:{properties:{sheetId:id,gridProperties:{rowCount:Math.max(rows,previous.gridProperties?.rowCount??rows),columnCount:Math.max(cols,previous.gridProperties?.columnCount??cols),frozenRowCount:1}},fields:'gridProperties(rowCount,columnCount,frozenRowCount)'}});
 requests.push({updateCells:{range:{sheetId:id,startRowIndex:0,endRowIndex:Math.max(rows,previous?.gridProperties?.rowCount??rows),startColumnIndex:0,endColumnIndex:Math.max(cols,previous?.gridProperties?.columnCount??cols)},rows:tab.rows.map(row=>({values:row.map(v=>({userEnteredValue:cellValue(v)}))})),fields:'userEnteredValue'}});
 requests.push({repeatCell:{range:{sheetId:id,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:cols},cell:{userEnteredFormat:{backgroundColor:{red:.91,green:.94,blue:.99},textFormat:{bold:true}}},fields:'userEnteredFormat'}});
 }
 if(initial)requests.push({deleteSheet:{sheetId:old[0]!.sheetId}});
 const body={requests};if(JSON.stringify(body).length>1_500_000)throw new Error('Report exceeds the current safe sync size. Keep using encrypted backups; larger reports need a future paged export.');
 // Atomic batch replaces only this app's managed workbook. A failed/ambiguous response is not success.
 await request(token,url+':batchUpdate','POST',body);
 const ranges=tabs.map(t=>'ranges='+encodeURIComponent("'"+t.title+"'!A1:"+String.fromCharCode(64+t.rows[0]!.length)+t.rows.length)).join('&');
 const read=await request<{valueRanges:{values?:unknown}[]}>(token,url+'/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&'+ranges);
 if(read.valueRanges.length!==tabs.length||tabs.some((t,i)=>!reportMatches(t.rows,read.valueRanges[i]?.values)))throw new Error('Spreadsheet verification failed. Retry sync; your local ledger is unchanged.');
 await verifyFile(token,link);
 const next={...link,lastSync:date,fingerprint:fingerprint(ledger)};await saveLink(next);return next;
}
export async function disconnectSheets(){configure();try{await GoogleSignin.revokeAccess();}catch{throw new Error('Google permission could not be revoked. Retry online or remove Utang Tracker access in your Google account.');}await GoogleSignin.signOut();await SecureStore.deleteItemAsync(key);}
