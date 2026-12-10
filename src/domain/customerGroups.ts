type GroupCustomer={id:number;name:string;contact:string;collection_group:string};
export function groupKey(value:string){return value.trim().replace(/\s+/g,' ').toLocaleLowerCase('en-PH');}
export function listGroups(customers:GroupCustomer[]){const groups=new Map<string,{key:string;label:string;count:number}>();for(const customer of customers){const key=groupKey(customer.collection_group);const existing=groups.get(key);if(existing)existing.count++;else groups.set(key,{key,label:customer.collection_group.trim()||'Unassigned',count:1});}return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label));}
export function searchKey(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('en-PH').trim().replace(/\s+/g,' ');}
export function matchesCustomer(customer:GroupCustomer|undefined,group:string|null,query:string,description=''){if(!customer)return false;if(group!==null&&groupKey(customer.collection_group)!==group)return false;const q=searchKey(query);if(!q)return true;
 if(/^#[0-9]+$/.test(q))return customer.id===Number(q.slice(1));
 const searchable=searchKey([customer.name,customer.contact,customer.collection_group,description].join(' '));
 if(q.split(' ').every(word=>searchable.includes(word)))return true;
 const digits=q.replace(/\D/g,'');return digits.length>=4&&/^[+\d\s().-]+$/.test(q)&&customer.contact.replace(/\D/g,'').includes(digits);}
