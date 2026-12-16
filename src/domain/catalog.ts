import {assertMoney} from './ledger';
import {normalizeMobile} from './butuan';
import {searchKey} from './customerGroups';
export type Product={id:number;name:string;unit_price:number;created_at:string};
export function productFields(name:string,price:number){const clean=name.trim().replace(/\s+/g,' ');assertMoney(price);if(!clean||clean.length>120||price<=0)throw new Error('Enter a product name (up to 120 characters) and positive unit price.');return {name:clean,unit_price:price};}
export type CustomerInput={name:string;contact:string;collection_group:string;purok?:string;street?:string};
export function customerImportKey(c:CustomerInput){return JSON.stringify([searchKey(c.name),searchKey(normalizeMobile(c.contact)),searchKey(c.collection_group)]);}
export function parseCustomerBatch(text:string,existing:CustomerInput[]){
 if(text.length>200000)throw new Error('Paste up to 500 customer rows at a time.');
 const lines=text.split(/\r?\n/).filter(x=>x.trim());if(!lines.length||lines.length>500)throw new Error('Paste 1–500 customer rows.');
 const seen=new Set(existing.map(customerImportKey));const rows:CustomerInput[]=[];let skipped=0;
 for(const [i,line] of lines.entries()){
  const cols=line.split('\t');if(cols.length>5)throw new Error('Row '+(i+1)+': use name, contact, barangay, purok and street columns.');
  const name=(cols[0]??'').trim(),contact=normalizeMobile(cols[1]??''),group=(cols[2]??'').trim().replace(/\s+/g,' ');
  const purok=(cols[3]??'').trim(),street=(cols[4]??'').trim();
  if(!name||name.length>120||contact.length>120||group.length>80||purok.length>120||street.length>200)throw new Error('Row '+(i+1)+': invalid customer name or field length.');
  const row={name,contact,collection_group:group,...(purok?{purok}:{}),...(street?{street}:{})};const key=customerImportKey(row);if(seen.has(key)){skipped++;continue;}seen.add(key);rows.push(row);
 }
 return {rows,skipped};
}
