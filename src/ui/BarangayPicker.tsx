import React,{useState} from 'react';
import {Pressable,Text,TextInput,View,StyleSheet} from 'react-native';
import {butuanBarangays} from '../domain/butuan';
import {useStyles,type Palette,space as sp,radius as r} from './theme';
export function BarangayPicker({value,onChange}:{value:string;onChange:(v:string)=>void}){
 const s=useStyles(styles),[open,setOpen]=useState(false),[search,setSearch]=useState('');
 const matches=butuanBarangays.filter(b=>b.toLowerCase().includes(search.trim().toLowerCase()));
 return <View style={s.wrap}><Pressable accessibilityRole="button" accessibilityState={{expanded:open}} onPress={()=>{setOpen(v=>!v);setSearch('');}} style={s.button}><Text style={s.label}>{open?'Hide barangay list':'Choose Butuan barangay'}</Text></Pressable>{open&&<View style={s.wrap}><Text style={s.body}>86 barangays · Butuan City. Search or browse.</Text><TextInput accessibilityLabel="Search barangays" value={search} onChangeText={setSearch} style={s.input} placeholder="Search barangay"/>{matches.map(b=><Pressable key={b} accessibilityRole="button" accessibilityState={{selected:value===b}} onPress={()=>{onChange(b);setOpen(false);}} style={s.button}><Text style={s.label}>{b}{value===b?' ✓':''}</Text></Pressable>)}{matches.length===0&&<Text style={s.body}>No matching barangay.</Text>}</View>}</View>;
}
const styles=(c:Palette)=>StyleSheet.create({wrap:{gap:sp.sm},button:{minHeight:52,padding:sp.md,borderRadius:r.control,borderWidth:1,borderColor:c.border,backgroundColor:c.soft,justifyContent:'center'},label:{fontSize:16,fontWeight:'600',color:c.text},body:{fontSize:16,color:c.secondary},input:{minHeight:52,borderRadius:r.control,borderWidth:1,borderColor:c.border,padding:sp.md,color:c.text,fontSize:16}});
