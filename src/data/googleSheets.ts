import {Platform} from 'react-native';
import {GoogleSignin,isSuccessResponse} from '@react-native-google-signin/google-signin';
import * as SecureStore from 'expo-secure-store';
import {getRandomBytesAsync} from 'expo-crypto';
import {bytesToHex} from '@noble/hashes/utils';
import {sheetsReport} from '../domain/sheetsReport';
import {parseSheetLink,assertPrivateFile,buildReportBatch,fullReportMatches,type SheetLink as Link,type FileInfo,type Permission,type TabProps} from '../domain/sheetsSafety';
import {exportLedger} from './ledger';
import {fingerprint} from './backupVerification';
import {today} from '../domain/ledger';
const scope='https://www.googleapis.com/auth/drive.file';
const key='utang.sheets.link.v1';
const identityKey='utang.sheets.install.v1';
// Android pilot only. Enable ONLY for a registered package/certificate in a configured build.
export const sheetsEnabled=Platform.OS==='android'&&process.env.EXPO_PUBLIC_GOOGLE_SHEETS_ENABLED==='true';

let configured=false;
function configure(){if(!sheetsEnabled)throw new Error('Google connection is not configured for this build.');if(!configured){GoogleSignin.configure({scopes:[scope],offlineAccess:false});configured=true;}}
export async function readLink():Promise<Link|null>{
 const raw=await SecureStore.getItemAsync(key);if(raw===null)return null;
 return parseSheetLink(raw);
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
async function verifyFile(token:string,link:Link){const url=drive+'/'+encodeURIComponent(link.fileId);
 const file=await request<FileInfo>(token,url+'?fields=id,mimeType,appProperties,trashed,ownedByMe');
 const list=await request<{permissions:Permission[];nextPageToken?:string}>(token,url+'/permissions?fields=nextPageToken,permissions(role,type)&pageSize=100');
 assertPrivateFile(file,link,list.permissions??[],list.nextPageToken);
}
export async function connectSheets():Promise<Link|null>{
 configure();await GoogleSignin.hasPlayServices({showPlayServicesUpdateDialog:true});
 const result=await GoogleSignin.signIn();if(!isSuccessResponse(result))return null;
 if(!result.data.scopes.includes(scope))throw new Error('Google file permission was not granted.');
 const prior=await readLink();if(prior&&prior.accountId!==result.data.user.id)throw new Error('Disconnect the previous Google account before linking another one.');
 const token=(await GoogleSignin.getTokens()).accessToken;
 if(prior){await verifyFile(token,prior);return prior;}
 const tag=await marker();
 const q=encodeURIComponent("trashed = false and appProperties has { key='utangMarker' and value='"+tag+"' }");
 const existing=await request<{files:FileInfo[];nextPageToken?:string;incompleteSearch?:boolean}>(token,drive+'?q='+q+'&fields=nextPageToken,incompleteSearch,files(id)&pageSize=100');
 if(existing.incompleteSearch||existing.nextPageToken||existing.files.length>1)throw new Error('Multiple managed files found. Resolve them before connecting.');
 const file=existing.files[0]??await request<FileInfo>(token,drive+'?fields=id','POST',{name:'Utang Tracker Records',mimeType:'application/vnd.google-apps.spreadsheet',appProperties:{utangMarker:tag}});
 const link:Link={accountId:result.data.user.id,email:result.data.user.email,fileId:file.id,marker:tag,lastSync:null,fingerprint:null};
 await verifyFile(token,link);await saveLink(link);return link;
}
type Metadata={sheets:{properties:TabProps}[]};
export async function syncSheets(link:Link):Promise<Link>{
 configure();const auth=await GoogleSignin.signInSilently();if(auth.type!=='success'||auth.data.user.id!==link.accountId||!auth.data.scopes.includes(scope))throw new Error('Reconnect the linked Google account before syncing.');
 const token=(await GoogleSignin.getTokens()).accessToken;
 await verifyFile(token,link);
 const ledger=await exportLedger(),date=new Date().toISOString(),day=today(),tabs=sheetsReport(ledger,day,date);
 const url=sheets+'/'+encodeURIComponent(link.fileId);
 const meta=await request<Metadata>(token,url+'?fields=sheets(properties(sheetId,title,gridProperties))');
 const old=meta.sheets.map(x=>x.properties);
 const body=buildReportBatch(tabs,old,link.lastSync===null);
 // Atomic batch replaces only this app's managed workbook. A failed/ambiguous response is not success.
 await verifyFile(token,link);
 await request(token,url+':batchUpdate','POST',body);
 const ranges=tabs.map(t=>'ranges='+encodeURIComponent("'"+t.title+"'")).join('&');
 const read=await request<{valueRanges:unknown[]}>(token,url+'/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&'+ranges);
 if(!fullReportMatches(tabs,read.valueRanges))throw new Error('Spreadsheet verification failed. Retry sync; your local ledger is unchanged.');
 await verifyFile(token,link);
 const next={...link,lastSync:date,fingerprint:fingerprint(ledger),ledgerDay:day};await saveLink(next);return next;
}
export async function disconnectSheets(){configure();try{await GoogleSignin.revokeAccess();}catch{throw new Error('Google permission could not be revoked. Retry online or remove Utang Tracker access in your Google account.');}await GoogleSignin.signOut();await SecureStore.deleteItemAsync(key);}
