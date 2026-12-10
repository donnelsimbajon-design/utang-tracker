import React,{useRef,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {File,Paths} from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import {exportLedger,restoreLedger} from '../data/ledger';
import {encryptBackup,decryptBackup} from '../data/backupCrypto';
import {MAX_BACKUP_BYTES} from '../domain/backup';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';

export function BackupScreen({empty,onBusy,onRestored}:{empty:boolean;onBusy:(v:boolean)=>void;onRestored:()=>Promise<void>}){const c=useAppearance().palette;const s=useStyles(makeStyles);
 const [password,setPassword]=useState(''),[repeat,setRepeat]=useState(''),[mode,setMode]=useState<'export'|'restore'>('export'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 const run=async(action:()=>Promise<void>)=>{if(lock.current)return;lock.current=true;setBusy(true);onBusy(true);setError('');try{await action();}catch(e){setError(e instanceof Error?e.message:'Backup operation failed.');}finally{lock.current=false;setBusy(false);onBusy(false);}};
 const clear=()=>{setPassword('');setRepeat('');};
 const makeBackup=()=>void run(async()=>{
  if(password!==repeat)throw new Error('Passphrases do not match.');
  if(!await Sharing.isAvailableAsync())throw new Error('File sharing is unavailable on this device.');
  const envelope=await encryptBackup(await exportLedger(),password);
  const file=new File(Paths.cache,'utang-backup-'+Date.now()+'.utang');
  file.create();file.write(envelope);
  await Sharing.shareAsync(file.uri,{mimeType:'application/octet-stream',dialogTitle:'Save encrypted backup'});
  clear();Alert.alert('Backup prepared','Keep a copy outside this app and store the passphrase separately. Check that the file was saved.');
 });
 const restore=()=>void run(async()=>{
  if(!empty)throw new Error('Restore requires an empty ledger.');
  const picked=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true});
  if(picked.canceled)return;
  const asset=picked.assets[0];if(!asset)throw new Error('No backup selected.');
  const file=new File(asset.uri);if((asset.size??file.size)>MAX_BACKUP_BYTES)throw new Error('Backup file is too large.');
  const backup=await decryptBackup(await file.text(),password);
  await restoreLedger(backup);clear();await onRestored();Alert.alert('Ledger restored','Your backup records have been restored. Review the balances before continuing.');
 });
 return <View style={s.card}>
  <Text style={s.heading}>Backup & restore</Text>
  <Text style={s.body}>Keep a password-protected copy outside this device. The backup contains customer, utang, installment and payment history.</Text>
  <View style={s.row}>{(['export','restore'] as const).map(x=><Pressable key={x} disabled={busy} accessibilityRole="button" accessibilityState={{selected:mode===x,disabled:busy}} onPress={()=>{setMode(x);setError('');clear();}} style={[s.chip,mode===x&&s.primary]}><Text style={[s.label,mode===x&&s.white]}>{x==='export'?'Create backup':'Restore backup'}</Text></Pressable>)}</View>
  <Text style={s.label}>Backup passphrase (12+ characters)</Text>
  <TextInput accessibilityLabel="Backup passphrase" autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy} value={password} onChangeText={setPassword} style={s.input}/>
  {mode==='export'&&<><Text style={s.label}>Repeat passphrase</Text><TextInput accessibilityLabel="Repeat passphrase" autoCapitalize="none" autoCorrect={false} secureTextEntry editable={!busy} value={repeat} onChangeText={setRepeat} style={s.input}/></>}
  <Text style={s.body}>{mode==='export'?'Choose a strong passphrase you can safely store. There is no password reset.':'Restore is available only on an empty ledger. Existing records are never overwritten.'}</Text>
  {error?<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>:null}
  {busy&&<ActivityIndicator color={c.primary}/>}
  <Pressable accessibilityRole="button" accessibilityState={{disabled:busy||(mode==='restore'&&!empty)||password.length<12}} disabled={busy||(mode==='restore'&&!empty)||password.length<12} onPress={mode==='export'?makeBackup:restore} style={[s.chip,s.primary,(busy||(mode==='restore'&&!empty)||password.length<12)&&{opacity:.5}]}><Text style={[s.label,s.white]}>{mode==='export'?'Encrypt & share backup':'Choose backup & restore'}</Text></Pressable>
  <Text style={s.body}>Beta feature. Verify recovery with sample records first. Keep this portable backup independently of the device encryption key.</Text>
 </View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({card:{backgroundColor:c.surface,borderWidth:1,borderColor:c.border,borderRadius:r.card,padding:sp.lg,gap:sp.md},heading:{fontSize:24,fontWeight:'800',color:c.text},body:{fontSize:16,color:c.secondary,lineHeight:24},label:{fontSize:16,fontWeight:'700',color:c.text,textAlign:'center'},row:{flexDirection:'row',flexWrap:'wrap',gap:sp.sm},chip:{minHeight:touch,flexGrow:1,padding:sp.md,justifyContent:'center',backgroundColor:c.soft,borderRadius:r.control},primary:{backgroundColor:c.primary},white:{color:c.onPrimary},input:{minHeight:touch,borderWidth:1,borderColor:c.border,borderRadius:r.control,padding:sp.md,fontSize:16,color:c.text},error:{fontSize:16,color:c.error}});
