// New-write limits, not a reason to discard existing legacy text.
export const MAX_BACKUP_ROWS=250000;
export const MAX_BACKUP_BYTES=64*1024*1024;
export const MAX_PLAINTEXT_BYTES=MAX_BACKUP_BYTES/2;
export const textLimits={description:500,item:120,note:500,storedNote:550} as const;
export function boundedText(value:string,label:string,max:number){const clean=value.trim();if(clean.length>max)throw new Error(label+' must be '+max+' characters or fewer.');return clean;}
export function debtDescription(value:string,kind:'cash'|'item',items:readonly {name:string}[]){const clean=boundedText(value,'Description',textLimits.description);if(clean)return clean;if(kind==='cash')return 'Cash utang';const joined=items.map(i=>i.name.trim()).join(', ');return joined.length<=textLimits.description?joined:'Item utang · '+items.length+' items';}
export function utf8Length(text:string){let n=0;for(const ch of text){const cp=ch.codePointAt(0)!;n+=cp<0x80?1:cp<0x800?2:cp<0x10000?3:4;}return n;}
export function capacityState(rows:number,bytes:number){const percent=Math.max(rows/MAX_BACKUP_ROWS,bytes/MAX_PLAINTEXT_BYTES)*100;return {rows,bytes,percent:Math.min(100,Math.floor(percent)),state:rows>MAX_BACKUP_ROWS||bytes>MAX_PLAINTEXT_BYTES?'exceeded':percent>=80?'near':'within'} as const;}
export function assertBackupCapacity(rows:number,bytes:number){if(capacityState(rows,bytes).state==='exceeded')throw new Error('Ledger exceeds the supported encrypted backup capacity. Keep existing records and copies; do not delete data or reinstall. Contact support for a larger-capacity export.');}
