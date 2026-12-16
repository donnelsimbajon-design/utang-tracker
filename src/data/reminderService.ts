import {Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {defaultReminder,validPreference,reminderPlan,localReminderTime,type ReminderPreference} from '../domain/reminders';
import {visitAlert} from '../domain/homeCollections';
import {paymentAlert} from '../domain/alerts';
import {today} from '../domain/ledger';
import type {Snapshot} from './ledger';

const setting='utang.reminders.v1',prefix='utang-due-v1-',channel='collection-reminders-audible-v2';
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(work:()=>Promise<T>):Promise<T>{const next=tail.then(work);tail=next.catch(()=>undefined);return next;}
export async function readReminderPreference():Promise<ReminderPreference>{
 const raw=await SecureStore.getItemAsync(setting);if(raw===null)return {...defaultReminder};const p:unknown=JSON.parse(raw);if(!validPreference(p))throw new Error('Invalid saved reminder settings.');return p;
}
async function setupChannel(){
 if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(channel,{name:'Utang collection alerts (sound and vibration)',importance:Notifications.AndroidImportance.HIGH,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE,sound:'default',enableVibrate:true,vibrationPattern:[0,250,150,250]});
}
async function permission(request:boolean){
 await setupChannel();let state=await Notifications.getPermissionsAsync();
 if(!state.granted&&request)state=await Notifications.requestPermissionsAsync();
 return state.granted;
}
async function reconcile(data:Snapshot,p:ReminderPreference){
 const existing=(await Notifications.getAllScheduledNotificationsAsync()).filter(n=>n.identifier.startsWith(prefix));
 const allowed=p.enabled&&await permission(false);
 const now=Date.now(),day=today();
 const plan=allowed?reminderPlan(data.customers,data.debts,data.collections,day,p,data.visits).map(n=>({...n,when:localReminderTime(n.date,p).getTime()})).filter(n=>n.when>now):[];
 const desired=new Map(plan.map(n=>[prefix+n.date,n]));
 let kept=0;
 for(const n of existing){
  const wanted=desired.get(n.identifier);
  if(wanted&&n.content.body===wanted.body&&n.content.title===wanted.title&&n.content.data?.when===wanted.when&&n.content.data?.channelVersion===2&&n.content.data?.kind===(wanted.followCount&&!wanted.dueCount?'utang-followup':'utang-due')){desired.delete(n.identifier);kept++;}
  else await Notifications.cancelScheduledNotificationAsync(n.identifier);
 }
 for(const [identifier,n] of desired){
  if(n.when<=Date.now())continue;
  await Notifications.scheduleNotificationAsync({identifier,content:{title:n.title,body:n.body,sound:'default',data:{kind:n.followCount&&!n.dueCount?'utang-followup':'utang-due',date:n.date,when:n.when,channelVersion:2}},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(n.when),channelId:channel}});
  kept++;
 }
 return {scheduled:kept,allowed};
}
export const refreshReminders=(data:Snapshot)=>serial(async()=>reconcile(data,await readReminderPreference()));
export const saveReminderPreference=(data:Snapshot,p:ReminderPreference)=>serial(async()=>{
 if(!validPreference(p))throw new Error('Invalid reminder settings.');
 if(p.enabled&&!await permission(true))throw new Error('Notification permission is off. Enable notifications in device settings.');
 await SecureStore.setItemAsync(setting,JSON.stringify(p));
 return reconcile(data,p);
});

// Only invoked after a successful locally committed payment and ledger refresh.
// Mark before delivery to avoid duplicate notifications after idempotent retries.
// A failed OS delivery never changes the ledger or the saved receipt.
export const notifyRecordedPayment=(data:Snapshot,id:number)=>serial(async()=>{
 const p=await readReminderPreference();if(!p.enabled||p.paymentAlerts!==true||!await permission(false))return;
 const payment=data.payments.find(x=>x.id===id&&x.kind==='regular'&&!x.reversed_on);
 const debt=payment?data.debts.find(d=>d.id===payment.debt_id):undefined;
 if(!debt)return;
 const key='utang.payment-alert.last.v1';const previous=Number(await SecureStore.getItemAsync(key)??0);
 if(!Number.isSafeInteger(id)||id<=0||Number.isSafeInteger(previous)&&id<=previous)return;
 await SecureStore.setItemAsync(key,String(id));
 const notice=paymentAlert(debt.customer_name,debt.balance,p.named);
 await Notifications.scheduleNotificationAsync({content:{...notice,sound:'default',data:{kind:'utang-payment',paymentId:id}},trigger:Platform.OS==='android'?{channelId:channel}:null});
});

export const notifyRecordedVisit=(data:Snapshot,id:number)=>serial(async()=>{
 const p=await readReminderPreference();if(!p.enabled||p.visitAlerts!==true||!await permission(false))return;
 const v=data.visits.find(v=>v.id===id),customer=v?data.customers.find(c=>c.id===v.customer_id):undefined;if(!v||!customer)return;
 const key='utang.visit-alert.last.v1',previous=Number(await SecureStore.getItemAsync(key)??0);if(!Number.isSafeInteger(id)||id<=0||Number.isSafeInteger(previous)&&id<=previous)return;
 await SecureStore.setItemAsync(key,String(id));const notice=visitAlert(customer.name,v,p.named);
 await Notifications.scheduleNotificationAsync({content:{...notice,sound:'default',data:{kind:'utang-visit',visitId:id}},trigger:Platform.OS==='android'?{channelId:channel}:null});
});
