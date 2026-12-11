import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import {Icon,BrandMark,type IconName} from './Brand';
import {useAppearance,useStyles,type Palette,space as sp,radius as r,touch} from './theme';
const key='utang.welcome.v1';
const features:{icon:IconName;title:string;detail:string}[]=[
 {icon:'customers',title:'Know who owes you',detail:'Keep customer records, cash utang and items together.'},
 {icon:'collections',title:'Keep track of hulog',detail:'See daily, weekly, kinsenas and other payment schedules.'},
 {icon:'lock',title:'Your ledger stays with you',detail:'Works offline. Make a protected backup to recover your records.'}
];
export function WelcomeGate({children}:{children:(showWelcome:()=>void)=>React.ReactNode}){
 const {palette:c,ready}=useAppearance();const s=useStyles(makeStyles);
 const [status,setStatus]=useState<'loading'|'welcome'|'ledger'>('loading');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);const saving=useRef(false);
 useEffect(()=>{let alive=true;void SecureStore.getItemAsync(key).then(value=>{if(alive)setStatus(value==='seen'?'ledger':'welcome');}).catch(()=>{if(alive){setError('Could not read your welcome preference. You can still use your ledger.');setStatus('welcome');}});return()=>{alive=false;};},[]);
 const finish=async()=>{if(saving.current)return;saving.current=true;setBusy(true);try{await SecureStore.setItemAsync(key,'seen');setStatus('ledger');}catch{setError('Could not save this preference. Continue for this session; the welcome may appear next time.');}finally{saving.current=false;setBusy(false);}};
 if(!ready||status==='loading')return <SafeAreaView style={s.safe}><View style={s.loading}><BrandMark/><ActivityIndicator color={c.primary}/><Text style={s.body}>Opening Utang Tracker</Text></View></SafeAreaView>;
 if(status==='ledger')return <>{children(()=>{setError('');setStatus('welcome');})}</>;
 return <SafeAreaView style={s.safe}><ScrollView style={{flex:1}} contentContainerStyle={s.content}>
 <View style={s.brandRow}><BrandMark/><Text style={s.brand}>Utang Tracker</Text></View>
 <View style={s.hero}><View style={s.heroIcon}><Icon name="utang" size={40} color={c.onPrimary}/></View><Text style={s.eyebrow}>YOUR EVERYDAY LEDGER</Text><Text accessibilityRole="header" style={s.heading}>Welcome to Utang Tracker</Text><Text style={s.heroBody}>Simple records. Clear balances. More time for your business.</Text></View>
 <View style={s.group}>{features.map((item,i)=><React.Fragment key={item.icon}>{i>0&&<View style={s.rule}/>}<View style={s.feature}><View style={s.icon}><Icon name={item.icon} size={25}/></View><View style={s.featureCopy}><Text style={s.title}>{item.title}</Text><Text style={s.body}>{item.detail}</Text></View></View></React.Fragment>)}</View>
 <Text style={s.body}>No account needed. Reminders are optional. The app records payments; it does not transfer money.</Text>
 {error?<Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text>:null}
 </ScrollView><View style={s.footer}>
 <Pressable testID="welcome-continue" accessibilityLabel="Get started" accessibilityRole="button" accessibilityState={{disabled:busy}} disabled={busy} onPress={()=>void finish()} style={({pressed})=>[s.button,pressed&&{backgroundColor:c.pressed},busy&&{opacity:.6}]}>{busy?<ActivityIndicator color={c.onPrimary}/>:<Text style={s.buttonText}>Get started</Text>}</Pressable>
 {error?<Pressable accessibilityRole="button" disabled={busy} style={s.secondaryButton} onPress={()=>setStatus('ledger')}><Text style={s.secondaryText}>Continue for this session</Text></Pressable>:null}
 <Text style={s.caption}>Revisit this welcome anytime in Tools.</Text></View></SafeAreaView>;
}
const makeStyles=(c:Palette)=>StyleSheet.create({
 safe:{flex:1,backgroundColor:c.canvas},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:sp.lg,padding:sp.xl},
 content:{width:'100%',maxWidth:540,alignSelf:'center',padding:sp.lg,gap:sp.lg},
 brandRow:{flexDirection:'row',alignItems:'center',gap:sp.md},brand:{fontSize:18,fontWeight:'600',color:c.text,flex:1},
 hero:{backgroundColor:c.primary,borderRadius:r.sheet,padding:sp.xl,gap:sp.md},
 heroIcon:{width:60,height:60,borderRadius:18,borderWidth:1,borderColor:c.heroRule,alignItems:'center',justifyContent:'center'},
 eyebrow:{fontSize:12,lineHeight:18,fontWeight:'600',letterSpacing:1,color:c.onPrimaryMuted},
 heading:{fontSize:32,lineHeight:39,letterSpacing:-.7,fontWeight:'700',color:c.onPrimary},
 heroBody:{fontSize:17,lineHeight:25,color:c.onPrimaryMuted},
 group:{backgroundColor:c.surface,borderRadius:r.card,paddingHorizontal:sp.lg},
 feature:{flexDirection:'row',alignItems:'center',gap:sp.md,paddingVertical:sp.md},
 featureCopy:{flex:1,gap:4},icon:{width:48,height:48,borderRadius:r.control,backgroundColor:c.soft,alignItems:'center',justifyContent:'center'},
 title:{fontSize:17,lineHeight:23,fontWeight:'600',color:c.text},body:{fontSize:15,lineHeight:22,color:c.secondary},
 rule:{height:StyleSheet.hairlineWidth,backgroundColor:c.border},footer:{width:'100%',maxWidth:540,alignSelf:'center',backgroundColor:c.canvas,padding:sp.lg,gap:sp.sm},
 button:{minHeight:56,backgroundColor:c.primary,borderRadius:r.control,padding:sp.md,justifyContent:'center',alignItems:'center'},
 buttonText:{fontSize:17,fontWeight:'600',color:c.onPrimary,textAlign:'center'},secondaryButton:{minHeight:touch,padding:sp.md,alignItems:'center',justifyContent:'center'},
 secondaryText:{fontSize:16,fontWeight:'600',color:c.primary},caption:{fontSize:13,lineHeight:19,color:c.secondary,textAlign:'center'},error:{fontSize:15,lineHeight:22,color:c.error}
});
