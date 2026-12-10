
export type KeyState={version:1;key:string;phase:'pending'|'ready';legacyRequired:boolean};
export function parseKeyState(raw:string|null):KeyState|null{
 if(raw===null)return null;
 let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('Database key state is invalid. Preserve your existing data.');}
 if(!value||typeof value!=='object')throw new Error('Invalid database key state.');
 const x=value as Partial<KeyState>;
 if(x.version!==1||typeof x.key!=='string'||!/^[a-f0-9]{64}$/.test(x.key)||!['pending','ready'].includes(x.phase??'')||typeof x.legacyRequired!=='boolean')throw new Error('Database key state is invalid. Preserve your existing data.');
 return x as KeyState;
}
export function startDecision(state:KeyState|null,encryptedExists:boolean,legacyExists:boolean){
 if(!state){if(encryptedExists)throw new Error('Database key unavailable. Existing records were not changed.');return 'create-key' as const;}
 if(state.phase==='ready'&&!encryptedExists)throw new Error('Encrypted ledger is missing. Do not create a replacement automatically.');
 if(state.phase==='pending'&&!encryptedExists&&state.legacyRequired&&!legacyExists)throw new Error('Original ledger is missing. Migration stopped.');
 return 'open-keyed' as const;
}
export const LEDGER_MARKER=0x5554414e;
export function initializationDecision(state:KeyState,marker:number,legacyExists:boolean){
 if(marker===LEDGER_MARKER)return state.phase==='ready'?'open' as const:'finish' as const;
 if(marker!==0||state.phase==='ready')throw new Error('Encrypted ledger initialization marker is invalid. No records were changed.');
 if(state.legacyRequired&&!legacyExists)throw new Error('Original ledger is missing. Migration stopped.');
 return state.legacyRequired?'migrate' as const:'initialize' as const;
}
