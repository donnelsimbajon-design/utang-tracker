import React,{useState} from 'react';
import {StyleSheet,Text,View} from 'react-native';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
import {Dropdown} from './Dropdown';
import {type ThemeChoice,type Language} from '../domain/appearance';
const themes:{value:ThemeChoice;label:string}[]=[{value:'system',label:'Follow system'},{value:'light',label:'Light'},{value:'dark',label:'Dark'}];
const languages:{value:Language;label:string}[]=[{value:'en',label:'English'},{value:'fil',label:'Tagalog'},{value:'ceb',label:'Bisaya'}];
export function AppearanceScreen(){
 const p=useAppearance(),s=useStyles(makeStyles),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const save=async(theme:ThemeChoice,language:Language)=>{if(busy)return;setBusy(true);setError('');try{await p.save(theme,language);}catch(e){setError(e instanceof Error?e.message:'Could not save settings.');}finally{setBusy(false);}};
 return <View style={s.wrap}><Text style={s.title}>{p.t('appearance')}</Text><Text style={s.body}>Choose the display that is easiest to read.</Text><View style={s.card}><Dropdown label="Theme" value={p.theme} values={themes.map(x=>x.value)} format={v=>themes.find(x=>x.value===v)?.label??v} disabled={busy||!p.ready} onChange={v=>void save(v,p.language)}/><Text style={s.body}>Current theme: {p.mode}</Text><Dropdown label="Language (preview)" value={p.language} values={languages.map(x=>x.value)} format={v=>languages.find(x=>x.value===v)?.label??v} disabled={busy||!p.ready} onChange={v=>void save(p.theme,v)}/><Text style={s.body}>Dashboard and navigation are translated. Detailed forms and receipts still use existing wording.</Text></View>{(error||p.error)?<Text accessibilityLiveRegion="polite" style={s.error}>{error||p.error}</Text>:null}</View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({wrap:{gap:sp.md},title:{fontSize:28,fontWeight:'800',color:c.text},body:{fontSize:16,lineHeight:24,color:c.secondary},label:{fontSize:16,fontWeight:'700',color:c.text},card:{backgroundColor:c.surface,borderRadius:r.card,borderWidth:1,borderColor:c.border,padding:sp.lg,gap:sp.md},option:{minHeight:touch,borderRadius:r.control,borderWidth:1,borderColor:c.border,padding:sp.md,justifyContent:'center'},active:{backgroundColor:c.soft,borderColor:c.primary},error:{fontSize:16,color:c.error}});
