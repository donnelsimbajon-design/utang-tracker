import {MAX_BACKUP_BYTES,MAX_PLAINTEXT_BYTES} from './backupLimits';
// Strict RFC 4648 base64 decoding, no dependency on runtime atob or native string coercion.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const values=new Int16Array(128).fill(-1);
for(let i=0;i<alphabet.length;i++)values[alphabet.charCodeAt(i)]=i;
function digit(text:string,i:number){const code=text.charCodeAt(i);const value=code<128?values[code]??-1:-1;if(value<0)throw new Error('Invalid backup base64 encoding.');return value;}
export function decodeCombined(text:string){
 if(text.length<40||text.length>MAX_BACKUP_BYTES||text.length%4!==0)throw new Error('Invalid backup ciphertext length.');
 const pad=text.endsWith('==')?2:text.endsWith('=')?1:0;
 const size=text.length/4*3-pad;
 if(size<28||size>MAX_PLAINTEXT_BYTES+28)throw new Error('Invalid backup ciphertext size.');
 const out=new Uint8Array(size);
 for(let i=0,j=0;i<text.length;i+=4){
  const last=i+4===text.length,a=digit(text,i),b=digit(text,i+1),c=last&&pad===2?0:digit(text,i+2),d=last&&pad?0:digit(text,i+3);
  if(last&&(pad===2&&(b&15)!==0||pad===1&&(c&3)!==0))throw new Error('Invalid backup base64 padding.');
  out[j++]=(a<<2)|(b>>4);if(j<size)out[j++]=(b<<4)|(c>>2);if(j<size)out[j++]=(c<<6)|d;
 }
 return out;
}
