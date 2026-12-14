import React,{useState} from 'react';
import {Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {validDate,today} from '../domain/ledger';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
import {Icon} from './Brand';
function toLocal(value:string){const d=validDate(value);return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),12);}
function fromLocal(d:Date){return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export function DateField({label,value,onChangeText,min,max}:{label:string;value:string;onChangeText:(v:string)=>void;min?:string;max?:string}){const c=useAppearance().palette;const s=useStyles(makeStyles);
 const [open,setOpen]=useState(false);let selected=toLocal(today()),minimum:Date|undefined,maximum:Date|undefined;
 try{selected=toLocal(value);}catch{}
 try{if(min)minimum=toLocal(min);}catch{}
 try{if(max)maximum=toLocal(max);}catch{}
 if(minimum&&maximum&&minimum>maximum){minimum=undefined;maximum=undefined;}
 if(minimum&&selected<minimum)selected=minimum;if(maximum&&selected>maximum)selected=maximum;
 return <View style={s.wrap}><Text style={s.label}>{label}</Text><View style={s.row}><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} style={s.input} placeholder="YYYY-MM-DD" placeholderTextColor={c.secondary}/><Pressable accessibilityRole="button" accessibilityLabel={'Choose '+label} onPress={()=>setOpen(x=>!x)} style={s.pick}><Icon name="calendar"/><Text style={s.small}>Choose date</Text></Pressable></View>{open&&<><DateTimePicker value={selected} mode="date" display={Platform.OS==='ios'?'inline':'default'} minimumDate={minimum} maximumDate={maximum} onChange={(event,date)=>{if(Platform.OS!=='ios'||event.type==='dismissed')setOpen(false);if(event.type==='set'&&date)onChangeText(fromLocal(date));}}/>{Platform.OS==='ios'&&<Pressable accessibilityRole="button" style={s.pick} onPress={()=>setOpen(false)}><Text style={s.label}>Done</Text></Pressable>}</>}</View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({wrap:{gap:4},row:{flexDirection:'row',gap:sp.sm,alignItems:'center'},label:{fontSize:16,fontWeight:'600',color:c.text},input:{flex:1,minWidth:0,minHeight:touch,borderWidth:1,borderColor:c.border,borderRadius:r.control,padding:sp.md,fontSize:16,color:c.text,backgroundColor:c.surface},pick:{minWidth:touch,minHeight:touch,padding:sp.sm,borderRadius:r.control,backgroundColor:c.soft,alignItems:'center',justifyContent:'center',gap:2},small:{color:c.primary,fontSize:14,fontWeight:'700'}});
