import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {File,Paths} from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import {exportLedger,restoreLedger} from '../data/ledger';
import {encryptBackup,decryptBackup} from '../data/backupCrypto';
import {fingerprint,readStamp,saveStamp} from '../data/backupVerification';
import {backupState,backupSummary,type BackupStamp} from '../domain/backupStatus';
import {MAX_BACKUP_BYTES,type Backup} from '../domain/backup';
import {capacityState,utf8Length,MAX_BACKUP_ROWS,MAX_PLAINTEXT_BYTES} from '../domain/backupLimits';
import {peso} from '../domain/ledger';
import {Dropdown} from './Dropdown';
import {Icon} from './Brand';
import {GoogleSheetsCard} from './GoogleSheetsCard';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
type Mode='export'|'verify'|'restore';
export function BackupScreen({empty,onBusy,onRestored,initialMode='export'}:{initialMode?:Mode;empty:boolean;onBusy:(v:boolean)=>void;onRestored:()=>Promise<void>}){const c=useAppearance().palette;const s=useStyles(makeStyles);
 const [password,setPassword]=useState(''),[repeat,setRepeat]=useState(''),[mode,setMode]=useState<Mode>(initialMode),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [googleBusy,setGoogleBusy]=useState(false),[advanced,setAdvanced]=useState(false);
 const [stamp,setStamp]=useState<BackupStamp|null>(null),[current,setCurrent]=useState<string|null>(null),[notice,setNotice]=useState(''),[preview,setPreview]=useState<Backup|null>(null);
 const lock=useRef(false);
 const [capacity,setCapacity]=useState<ReturnType<typeof capacityState>|null>(null);
 const measure=(ledger:Backup)=>setCapacity(capacityState(backupSummary(ledger).rows,utf8Length(JSON.stringify(ledger))));
 useEffect(()=>{let alive=true;void Promise.all([readStamp(),exportLedger()]).then(([saved,ledger])=>{if(alive){setStamp(saved);setCurrent(fingerprint(ledger));measure(ledger);}}).catch(e=>{if(alive)setNotice(e instanceof Error?e.message:'Could not check the backup status. Keep existing records and independent copies.');});return()=>{alive=false;};},[]);
 const run=async(action:()=>Promise<void>)=>{if(lock.current||googleBusy)return;lock.current=true;setBusy(true);onBusy(true);setError('');setNotice('');try{await action();}catch(e){setError(e instanceof Error?e.message:'Backup operation failed.');}finally{lock.current=false;setBusy(false);onBusy(false);}};
 const clear=()=>{setPassword('');setRepeat('');setPreview(null);};
 const switchMode=(m:Mode)=>{setMode(m);setError('');setNotice('');clear();};
 const checkCurrent=async()=>{const ledger=await exportLedger();measure(ledger);const hash=fingerprint(ledger);setCurrent(hash);return hash;};
 const recordVerified=async(hash:string)=>{const next={verifiedAt:new Date().toISOString(),fingerprint:hash};await saveStamp(next);setStamp(next);};
 const makeBackup=()=>void run(async()=>{
  if(password!==repeat)throw new Error('Passphrases do not match.');
  if(!await Sharing.isAvailableAsync())throw new Error('File sharing is unavailable on this device.');
  const ledger=await exportLedger();measure(ledger);const envelope=await encryptBackup(ledger,password);
  if(fingerprint(await decryptBackup(envelope,password))!==fingerprint(ledger))throw new Error('Backup self-check failed. No file was shared.');
  const file=new File(Paths.cache,'utang-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.utang');
  file.create();file.write(envelope);
  // Keep the encrypted cache file available for asynchronous receivers. The OS may reclaim it.
  if(await file.text()!==envelope)throw new Error('Backup file could not be verified.');
  await Sharing.shareAsync(file.uri,{mimeType:'application/octet-stream',dialogTitle:'Save encrypted backup to Drive or Files'});
  setCurrent(fingerprint(ledger));clear();setMode('verify');setNotice('Choose the copy saved outside this app and enter its passphrase again. Opening the share menu does not prove it was uploaded.');
 });
 const choose=()=>void run(async()=>{
  setPreview(null);if(mode==='restore'&&!empty)throw new Error('Restore requires an empty ledger.');
  const picked=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true});if(picked.canceled)return;
  const asset=picked.assets[0];if(!asset)throw new Error('No backup selected.');
  const file=new File(asset.uri);
  let backup:Backup;
  try{if(!file.exists||file.size<=0||(asset.size??0)>MAX_BACKUP_BYTES||file.size>MAX_BACKUP_BYTES)throw new Error('Backup file is missing, empty or too large.');backup=await decryptBackup(await file.text(),password);}
  finally{try{if(file.uri.startsWith(Paths.cache.uri.endsWith('/')?Paths.cache.uri:Paths.cache.uri+'/')&&file.exists)file.delete();}catch{/* copied encrypted cache cleanup only */}}
  setPassword('');
  if(mode==='verify'){const hash=fingerprint(backup),live=await checkCurrent();await recordVerified(hash);setNotice(hash===live?'Selected copy verified against your current ledger. Keep it outside the app and confirm its location in Drive.':'Selected copy is readable but differs from this ledger. Create a fresh backup before relying on it.');}
  else setNotice('Review the selected backup before restoring.');
  setPreview(backup);
 });
 const restore=()=>{if(!preview||!empty||lock.current)return;const selected=preview;Alert.alert('Restore this backup?','All records in the selected backup will be restored into an empty ledger. Existing records cannot be overwritten.',[{text:'Cancel',style:'cancel'},{text:'Restore',onPress:()=>void run(async()=>{await restoreLedger(selected);clear();try{await onRestored();const hash=await checkCurrent();if(hash!==fingerprint(selected))throw new Error('Restored snapshot changed after commit.');await recordVerified(hash);setNotice('Restored records match the selected backup. Keep the original recovery file.');Alert.alert('Ledger restored','Review your restored balances and history.');}catch{Alert.alert('Records restored','The restore was committed, but the status could not be refreshed. Reopen the ledger and verify the backup. Do not restore again.');}})}]);};
 const state=backupState(stamp,current),facts=preview?backupSummary(preview):null;
 const action=(label:string,fn:()=>void,primary=false,disabled=false)=><Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{disabled:busy||googleBusy||disabled}} disabled={busy||googleBusy||disabled} onPress={fn} style={({pressed})=>[s.button,primary&&s.primary,(busy||disabled)&&{opacity:.5},pressed&&{opacity:.75}]}><Text style={[s.actionText,primary&&s.white]}>{label}</Text></Pressable>;
 return <View style={s.wrap}><Text accessibilityRole="header" style={s.heading}>Backup & sync</Text><Text style={s.body}>One encrypted file saves every customer, address, utang, installment, payment, correction and collection visit. Restore the entire ledger on an empty installation; do not enter each customer again.</Text>
 <View style={s.card}><View style={s.row}><View style={s.icon}><Icon name="lock" size={26}/></View><View style={{flex:1,gap:4}}><Text style={s.title}>Encrypted recovery backup</Text><Text style={[s.status,state==='changed'&&{color:c.warning}]}>{state==='current'?'Selected copy matches ledger':state==='changed'?'Ledger changed since verification':state==='unknown'?'Status not checked':'No verified copy yet'}</Text></View></View>
 {capacity&&<View style={s.inset}><Text style={s.label}>Backup capacity · {capacity.percent}% used</Text><Text style={s.muted}>{capacity.rows.toLocaleString()} of {MAX_BACKUP_ROWS.toLocaleString()} records · {(capacity.bytes/1048576).toFixed(2)} of {MAX_PLAINTEXT_BYTES/1048576} MiB</Text><Text style={[s.body,capacity.state!=='within'&&{color:c.warning}]}>{capacity.state==='exceeded'?'This ledger exceeds the supported backup size. Preserve all records and seek support.':capacity.state==='near'?'Approaching the backup limit. Keep verified independent copies and arrange a larger-capacity export.':'Within current backup format limits.'}</Text></View>}<Text style={s.body}>Last file verification: {stamp?new Date(stamp.verifiedAt).toLocaleString():'Never'}</Text><Text style={s.muted}>Verification checks the selected file, not its cloud location or continued availability.</Text></View>
 <View style={s.card}><Dropdown label="Backup action" value={mode} values={['export','verify','restore'] as const} format={m=>m==='export'?'Create':m==='verify'?'Verify':'Restore'} disabled={busy||googleBusy} onChange={switchMode}/><Text style={s.title}>{mode==='export'?'Create encrypted backup':mode==='verify'?'Verify saved backup':'Restore records'}</Text>{mode==='export'&&<Text style={s.body}>Save a copy outside this app (for example your private Drive or a computer). Keep your passphrase separately, verify the saved file, and make a fresh backup before updating.</Text>}
 <Text style={s.label}>Backup passphrase (12–256 characters)</Text><TextInput accessibilityLabel="Backup passphrase" autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy&&!googleBusy} value={password} onChangeText={setPassword} style={s.input}/>
 {mode==='export'&&<><Text style={s.label}>Repeat passphrase</Text><TextInput accessibilityLabel="Repeat passphrase" autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy&&!googleBusy} value={repeat} onChangeText={setRepeat} style={s.input}/></>}
 <Text style={s.body}>{mode==='export'?'There is no passphrase reset. Store it safely.':mode==='verify'?'Select the file you saved to Drive or another independent location. Verification does not change any records.':'Restore includes customer balances and all payment history. It is only allowed into a completely empty ledger; no existing records will be overwritten.'}</Text>
 {mode==='restore'&&!empty&&<Text style={s.status}>Existing records detected. Restore unavailable.</Text>}
 {action(mode==='export'?'Encrypt & share backup':'Choose backup file',mode==='export'?makeBackup:choose,true,password.length<12||password.length>256||(mode==='restore'&&!empty))}
 {busy&&<ActivityIndicator color={c.primary}/>}
 {error?<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>:null}{notice?<Text accessibilityLiveRegion="polite" style={s.body}>{notice}</Text>:null}
 {facts&&<View style={s.inset}><Text style={s.title}>Selected backup</Text><Text style={s.body}>{facts.customers} customers · {facts.debts} debts</Text><Text style={s.body}>{facts.payments} payment records · {facts.rows} total rows</Text><Text style={s.label}>Outstanding {peso(facts.outstanding)}</Text>{mode==='restore'&&action('Confirm restore',restore,true,!empty)}</View>}
 </View><View style={s.card}><Pressable accessibilityRole="button" accessibilityState={{expanded:advanced,disabled:busy||googleBusy}} disabled={busy||googleBusy} onPress={()=>setAdvanced(v=>!v)} style={s.row}><Icon name="settings"/><Text style={[s.label,{flex:1}]}>Advanced connections</Text><Icon name="chevron" color={c.secondary}/></Pressable>{advanced&&<GoogleSheetsCard currentFingerprint={current} disabled={busy||googleBusy} onBusy={v=>{setGoogleBusy(v);onBusy(v);}}/>}</View><Text style={s.muted}>QA version. Test recovery on another device with fictional records before storing actual customer data.</Text></View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({wrap:{gap:sp.lg},heading:{fontSize:32,lineHeight:39,fontWeight:'700',color:c.text},title:{fontSize:19,lineHeight:25,fontWeight:'600',color:c.text},card:{backgroundColor:c.surface,borderRadius:r.card,padding:sp.lg,gap:sp.md,borderWidth:1,borderColor:c.border},row:{flexDirection:'row',alignItems:'center',gap:sp.md},icon:{width:48,height:48,backgroundColor:c.soft,borderRadius:r.control,alignItems:'center',justifyContent:'center'},status:{fontSize:16,lineHeight:23,color:c.primary,fontWeight:'600'},body:{fontSize:16,color:c.text,lineHeight:23},muted:{fontSize:16,color:c.secondary,lineHeight:23},label:{fontSize:16,fontWeight:'600',color:c.text},options:{flexDirection:'row',flexWrap:'wrap',gap:sp.sm},button:{minHeight:touch,flexGrow:1,padding:sp.md,justifyContent:'center',backgroundColor:c.soft,borderRadius:r.control},primary:{backgroundColor:c.primary},actionText:{fontSize:16,color:c.primary,fontWeight:'600',textAlign:'center'},white:{color:c.onPrimary},input:{minHeight:56,borderWidth:1,borderColor:c.border,borderRadius:r.control,padding:sp.md,fontSize:16,color:c.text},error:{fontSize:16,color:c.error},inset:{backgroundColor:c.canvas,borderRadius:r.control,padding:sp.md,gap:sp.sm}});
