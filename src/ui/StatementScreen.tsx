import React,{useState} from 'react';
import {Alert,Pressable,Share,StyleSheet,Text,View} from 'react-native';
import {statementText,type Statement} from '../domain/statements';
import {peso} from '../domain/ledger';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
export function StatementScreen({statement:s,onDebt}:{statement:Statement;onDebt:(id:number)=>void}){const c=useAppearance().palette;const styles=useStyles(makeStyles);
 const [limit,setLimit]=useState(20),[debtLimit,setDebtLimit]=useState(20);
 const share=()=>Alert.alert('Share customer statement?','Includes this customer’s name, debts and payment history. Check the recipient before sending.',[{text:'Cancel',style:'cancel'},{text:'Share',onPress:()=>{void Share.share({message:statementText(s),title:'Customer account statement'}).catch(()=>Alert.alert('Unable to share','Try again.'));}}]);
 return <View style={styles.wrap}>
  <Text style={styles.heading}>Customer statement</Text>
  <Text style={styles.title}>{s.customer.name}</Text><Text style={styles.muted}>As of {s.day} · {s.active} active utang</Text>
  <View style={styles.hero}><Text style={styles.white}>Total outstanding</Text><Text style={styles.amount}>{peso(s.balance)}</Text><Text style={styles.white}>Due now · {peso(s.dueNow)}</Text></View>
  <View style={styles.card}><Text style={styles.title}>Account summary</Text><Text style={styles.body}>Original total · {peso(s.total)}</Text><Text style={styles.body}>Valid payments · {peso(s.paid)}</Text><Pressable style={styles.button} accessibilityRole="button" onPress={share}><Text style={styles.buttonText}>Share statement</Text></Pressable><Text style={styles.muted}>Personal ledger statement, not an official invoice.</Text></View>
  <View style={styles.card}><Text style={styles.title}>Payment history facts</Text><Text style={styles.body}>Recorded valid hulog · {s.facts.validHulogCount}</Text><Text style={styles.body}>Last hulog · {s.facts.lastHulog??'None recorded'}</Text><Text style={styles.body}>Unpaid overdue installments · {s.facts.overdueInstallments}</Text><Text style={styles.body}>Overdue amount · {peso(s.facts.overdueAmount)}</Text><Text style={styles.muted}>Current recorded facts only, not a customer rating.</Text></View><Text style={styles.title}>Utang records</Text>
  {!s.entries.length&&<Text style={styles.muted}>No utang recorded.</Text>}
  {s.entries.slice(0,debtLimit).map(d=><Pressable key={d.id} style={styles.card} accessibilityRole="button" onPress={()=>onDebt(d.id)}><Text style={styles.body}>{d.description}</Text><Text style={styles.title}>{peso(d.balance)}</Text><Text style={styles.muted}>{d.balance===0?'Fully paid':'Remaining'} · {peso(d.paid)} paid of {peso(d.total)}</Text>{d.nextDue&&<Text style={styles.muted}>Next future due: {d.nextDue}</Text>}<Text style={styles.link}>View ledger</Text></Pressable>)}
  {debtLimit<s.entries.length&&<Pressable accessibilityRole="button" style={styles.card} onPress={()=>setDebtLimit(x=>x+20)}><Text style={styles.link}>Show more debts ({s.entries.length-debtLimit} remaining)</Text></Pressable>}
  <Text style={styles.title}>Payment history</Text>
  {!s.history.length&&<Text style={styles.muted}>No payments recorded.</Text>}
  {s.history.slice(0,limit).map(p=><View key={p.id} style={styles.card}><Text style={styles.body}>{p.paid_on} · #{p.id}</Text><Text style={styles.title}>{peso(p.amount)}</Text><Text style={styles.muted}>{p.kind==='down'?'Down payment':'Hulog'} · Debt #{p.debt_id}</Text>{p.reversed_on&&<Text style={styles.warning}>Corrected {p.reversed_on}</Text>}</View>)}
  {limit<s.history.length&&<Pressable accessibilityRole="button" style={styles.card} onPress={()=>setLimit(x=>x+20)}><Text style={styles.link}>Show more payments ({s.history.length-limit} remaining)</Text></Pressable>}
 </View>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({wrap:{gap:sp.md},heading:{fontSize:28,fontWeight:'800',color:c.text},title:{fontSize:20,fontWeight:'700',color:c.text},body:{fontSize:16,color:c.text,lineHeight:24},muted:{fontSize:14,color:c.secondary,lineHeight:20},hero:{backgroundColor:c.primary,borderRadius:r.card,padding:sp.xl,gap:sp.sm},white:{color:c.onPrimary,fontSize:16},amount:{color:c.onPrimary,fontSize:32,fontWeight:'800',fontVariant:['tabular-nums']},card:{backgroundColor:c.surface,borderRadius:r.card,padding:sp.lg,borderWidth:1,borderColor:c.border,gap:sp.sm,minHeight:touch},button:{backgroundColor:c.primary,minHeight:touch,borderRadius:r.control,alignItems:'center',justifyContent:'center',padding:sp.md},buttonText:{color:c.onPrimary,fontSize:16,fontWeight:'700'},link:{color:c.primary,fontSize:16,fontWeight:'700'},warning:{color:c.warning,fontWeight:'700'}});
