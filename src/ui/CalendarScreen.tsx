import React,{useMemo,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import {collectionCalendar,dueOnDate} from '../domain/calendar';
import {peso} from '../domain/ledger';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
type Row={debtId:number;dueDate:string;balance:number;customer:string;description:string};
export function CalendarScreen({rows,day,onDebt,onArrears}:{rows:Row[];day:string;onDebt:(id:number)=>void;onArrears:()=>void}){const c=useAppearance().palette;const s=useStyles(makeStyles);
 const [days,setDays]=useState<7|30>(7),[selected,setSelected]=useState(day),[limit,setLimit]=useState(30);
 const result=useMemo(()=>collectionCalendar(rows,day,days),[rows,day,days]);
 const active=result.days.some(d=>d.date===selected)?selected:day;
 const chosen=useMemo(()=>dueOnDate(rows,active),[rows,active]);
 return <View style={s.container}>
 <Text style={s.heading}>Collection calendar</Text>
 <Text style={s.body}>Plan your upcoming collections. Amounts reflect the unpaid portion of each scheduled installment.</Text>
 <View style={s.row}>{([7,30] as const).map(n=><Pressable key={n} accessibilityRole="button" accessibilityState={{selected:days===n}} style={[s.chip,days===n&&s.active]} onPress={()=>{setDays(n);setSelected(day);setLimit(30);}}><Text style={[s.label,days===n&&s.white]}>{n} days</Text></Pressable>)}</View>
 <View style={s.hero}><Text style={s.white}>Scheduled outstanding · next {days} days including today</Text><Text style={s.amount}>{peso(result.total)}</Text></View>
 <Pressable style={s.card} accessibilityRole="button" onPress={onArrears}><Text style={s.label}>Past-due amount (separate)</Text><Text style={s.balance}>{peso(result.arrears)}</Text><Text style={s.body}>{result.arrearsDebts} debt records · View overdue</Text></Pressable>
 <Text style={s.title}>Select a collection date</Text>
 <View style={s.row}>{result.days.map(d=><Pressable accessibilityRole="button" accessibilityState={{selected:active===d.date}} accessibilityLabel={d.date+', '+peso(d.amount)+' due, '+d.debtCount+' debts'} key={d.date} onPress={()=>{setSelected(d.date);setLimit(30);}} style={[s.date,active===d.date&&s.active]}><Text style={[s.label,active===d.date&&s.white]}>{d.date.slice(5)}</Text><Text style={[s.small,active===d.date&&s.white]}>{peso(d.amount)}</Text><Text style={[s.small,active===d.date&&s.white]}>{d.debtCount} debts</Text></Pressable>)}</View>
 <Text style={s.title}>{active} · {peso(chosen.reduce((n,i)=>n+i.balance,0))}</Text>
 {!chosen.length?<Text style={s.body}>No unpaid installments scheduled on this date.</Text>:chosen.slice(0,limit).map(i=><Pressable style={s.card} key={i.debtId} accessibilityRole="button" onPress={()=>onDebt(i.debtId)}><Text style={s.label}>{i.customer}</Text><Text style={s.body}>{i.description}</Text><Text style={s.balance}>{peso(i.balance)}</Text><Text style={s.body}>View utang ledger</Text></Pressable>)}
 {chosen.length>limit&&<Pressable style={s.card} accessibilityRole="button" onPress={()=>setLimit(n=>n+30)}><Text style={s.label}>Show more ({chosen.length-limit} remaining)</Text></Pressable>}
 </View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({container:{gap:sp.md},heading:{fontSize:28,fontWeight:'800',color:c.text},title:{fontSize:20,fontWeight:'700',color:c.text},body:{fontSize:16,lineHeight:24,color:c.secondary},row:{flexDirection:'row',flexWrap:'wrap',gap:sp.sm},chip:{minHeight:touch,minWidth:touch,padding:sp.md,justifyContent:'center',backgroundColor:c.soft,borderRadius:r.control},active:{backgroundColor:c.primary},white:{color:c.onPrimary},label:{fontSize:16,fontWeight:'700',color:c.text},small:{fontSize:13,color:c.secondary},hero:{backgroundColor:c.primary,padding:sp.xl,borderRadius:r.card,gap:sp.sm},amount:{fontSize:32,fontWeight:'800',color:c.onPrimary,fontVariant:['tabular-nums']},card:{backgroundColor:c.surface,padding:sp.lg,borderRadius:r.card,borderWidth:1,borderColor:c.border,gap:sp.sm,minHeight:touch},balance:{fontSize:24,fontWeight:'800',color:c.primary,fontVariant:['tabular-nums']},date:{flexGrow:1,flexBasis:'29%',minWidth:touch,minHeight:touch,padding:sp.sm,gap:4,borderRadius:r.control,backgroundColor:c.soft}});
