import {titles,cellValue,type ReportTab,reportMatches} from './sheetsReport';
import {utf8Length} from './backupLimits';
import {validDate} from './ledger';
export type SheetLink={accountId:string;email:string;fileId:string;marker:string;lastSync:string|null;fingerprint:string|null;ledgerDay?:string};
export function parseSheetLink(raw:string):SheetLink{
 const x=JSON.parse(raw);
 if(!x||typeof x.accountId!=='string'||!x.accountId||typeof x.email!=='string'||!x.email||typeof x.fileId!=='string'||! /^[\w-]{1,200}$/.test(x.fileId)||typeof x.marker!=='string'||! /^[a-f0-9]{32}$/.test(x.marker)||!(x.lastSync===null||typeof x.lastSync==='string'&&Number.isFinite(Date.parse(x.lastSync)))||!(x.fingerprint===null||typeof x.fingerprint==='string'&&/^[a-f0-9]{64}$/.test(x.fingerprint))||(x.lastSync===null)!==(x.fingerprint===null))throw new Error('Saved Google connection is invalid. Disconnect before reconnecting.');
 if(x.ledgerDay!==undefined)validDate(x.ledgerDay);
 return {accountId:x.accountId,email:x.email,fileId:x.fileId,marker:x.marker,lastSync:x.lastSync,fingerprint:x.fingerprint,...(x.ledgerDay!==undefined?{ledgerDay:x.ledgerDay}:{})};
}
export function syncState(link:SheetLink,current:string|null,day:string){if(!link.lastSync)return 'never';if(current===null)return 'unknown';return link.fingerprint===current&&link.ledgerDay===day?'matched':'stale';}
export type FileInfo={id:string;mimeType?:string;appProperties?:Record<string,string>;trashed?:boolean;ownedByMe?:boolean};
export type Permission={role:string;type:string};
export function assertPrivateFile(file:FileInfo,link:SheetLink,permissions:Permission[],nextPageToken?:string){
 if(file.id!==link.fileId||file.trashed!==false||file.mimeType!=='application/vnd.google-apps.spreadsheet'||file.appProperties?.utangMarker!==link.marker||file.ownedByMe!==true||nextPageToken||permissions.length!==1||permissions[0]?.role!=='owner'||permissions[0]?.type!=='user')throw new Error('The spreadsheet could not be confirmed private and app-owned. Check sharing and reconnect. Sync success was not recorded.');
}
export type TabProps={sheetId:number;title:string;gridProperties?:{rowCount:number;columnCount:number}};
export function buildReportBatch(tabs:ReportTab[],old:TabProps[],allowInitial:boolean){
 if(tabs.length!==titles.length||tabs.some((t,i)=>t.title!==titles[i]||!t.rows.length||!t.rows[0]?.length||t.rows.some(r=>r.length!==t.rows[0]!.length)))throw new Error('Invalid report layout.');
 const initial=allowInitial&&old.length===1&&old[0]?.title==='Sheet1';
 if(!initial&&(old.length!==titles.length||!titles.every(t=>old.some(x=>x.title===t))))throw new Error('Managed sheet tabs were changed. No data was overwritten.');
 if(new Set(old.map(x=>x.sheetId)).size!==old.length)throw new Error('Invalid spreadsheet tab identity.');
 const requests:unknown[]=[];let cells=0;const usedIds=new Set(old.map(x=>x.sheetId));
 for(let i=0;i<tabs.length;i++){const t=tabs[i]!,rows=t.rows.length,cols=t.rows[0]!.length;
  const previous=old.find(x=>x.title===t.title);let id=previous?.sheetId??(1000+i);
  if(!previous){while(usedIds.has(id))id++;usedIds.add(id);}
  const rowCount=Math.max(rows,previous?.gridProperties?.rowCount??rows),columnCount=Math.max(cols,previous?.gridProperties?.columnCount??cols);
  if(!Number.isSafeInteger(rowCount)||!Number.isSafeInteger(columnCount)||rowCount<1||columnCount<1)throw new Error('Invalid spreadsheet dimensions.');
  cells+=rowCount*columnCount;if(cells>2000000)throw new Error('Managed workbook is too large for verified sync. Keep your encrypted backups.');
  const gridProperties={rowCount,columnCount,frozenRowCount:1};
  requests.push(previous?{updateSheetProperties:{properties:{sheetId:id,gridProperties},fields:'gridProperties(rowCount,columnCount,frozenRowCount)'}}:{addSheet:{properties:{sheetId:id,title:t.title,gridProperties}}});
  requests.push({updateCells:{range:{sheetId:id,startRowIndex:0,endRowIndex:rowCount,startColumnIndex:0,endColumnIndex:columnCount},rows:t.rows.map(row=>({values:row.map(v=>({userEnteredValue:cellValue(v)}))})),fields:'userEnteredValue'}});
  requests.push({repeatCell:{range:{sheetId:id,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:cols},cell:{userEnteredFormat:{backgroundColor:{red:.91,green:.94,blue:.99},textFormat:{bold:true}}},fields:'userEnteredFormat'}});
 }
 if(initial)requests.push({deleteSheet:{sheetId:old[0]!.sheetId}});
 const body={requests};if(utf8Length(JSON.stringify(body))>1500000)throw new Error('Report exceeds the current safe sync size. Keep using encrypted backups.');
 return body;
}
export function fullReportMatches(tabs:ReportTab[],values:unknown){
 if(!Array.isArray(values)||values.length!==tabs.length)return false;
 return tabs.every((t,i)=>{const v=values[i];if(!v||typeof v.range!=='string'||!(v.range.startsWith(t.title+'!')||v.range.startsWith("'"+t.title+"'!")))return false;
 const rows=v.values;if(!Array.isArray(rows))return false;
 // Google omits trailing empty rows and columns. Full-column/tab readback must contain no unexpected nonempty cells.
 return reportMatches(t.rows,rows);});
}
