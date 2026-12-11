export type ThemeChoice='system'|'light'|'dark';
export type Language='en'|'fil'|'ceb';
export const light={canvas:'#F2F2F7',surface:'#FFFFFF',primary:'#0058C8',pressed:'#00449D',soft:'#E8F0FC',text:'#1C1C1E',secondary:'#595961',border:'#D1D1D6',error:'#B42318',warning:'#92510D',onPrimary:'#FFFFFF',onPrimaryMuted:'#EAF2FF',heroRule:'#8BB8F5'};
export type Palette=typeof light;
export const dark:Palette={canvas:'#101014',surface:'#1C1C1E',primary:'#92BFFF',pressed:'#74A7F2',soft:'#23334C',text:'#F5F5F7',secondary:'#B9B9C2',border:'#48484A',error:'#FFB4AB',warning:'#FFD08A',onPrimary:'#102442',onPrimaryMuted:'#193459',heroRule:'#365888'};
export function resolveTheme(choice:ThemeChoice,system:'light'|'dark'|null|undefined){return choice==='system'?(system==='dark'?'dark':'light'):choice;}
export function isTheme(x:unknown):x is ThemeChoice{return x==='system'||x==='light'||x==='dark';}
export function isLanguage(x:unknown):x is Language{return x==='en'||x==='fil'||x==='ceb';}
export const defaultAppearance={theme:'system' as ThemeChoice,language:'en' as Language};
export const words={
 en:{Home:'Home',Customers:'Customers',Utang:'Utang',Collections:'Collections',overview:'Business overview',outstanding:'Total outstanding',collected:'Collected today',due:'Due now',dueToday:'Due today',overdue:'Overdue',dueBreakdown:'Due now includes today and overdue payments.',recentPayments:'Recent payments',open:"Open today's collections",active:'Active utang',quick:'Quick actions',newDebt:'New utang',newCustomer:'New customer',calendar:'Collection calendar',reports:'Collection reports',recent:'Recent utang',tools:'Tools',settings:'Settings & tools',appearance:'Appearance & language',onDevice:'Stored on this device',ledger:'Your collection ledger'},
 fil:{Home:'Home',Customers:'Mga suki',Utang:'Utang',Collections:'Singilan',overview:'Buod ng negosyo',outstanding:'Kabuuang natitirang utang',collected:'Nakolekta ngayon',due:'Dapat bayaran na',dueToday:'Bayarin ngayong araw',overdue:'Lampas sa takdang araw',dueBreakdown:'Kasama sa dapat bayaran na ang bayarin ngayon at mga lampas sa takdang araw.',recentPayments:'Mga bagong bayad',open:'Buksan ang singilan ngayon',active:'Aktibong utang',quick:'Mabilis na aksyon',newDebt:'Bagong utang',newCustomer:'Bagong suki',calendar:'Kalendaryo ng singilan',reports:'Ulat ng singilan',recent:'Mga bagong utang',tools:'Tools',settings:'Mga setting at tools',appearance:'Itsura at wika',onDevice:'Naka-save sa device',ledger:'Talaan ng singilan'},
 ceb:{Home:'Home',Customers:'Mga suki',Utang:'Utang',Collections:'Singlonon',overview:'Kinatibuk-ang negosyo',outstanding:'Kinatibuk-ang nahibiling utang',collected:'Nakolekta karon',due:'Bayranon na',dueToday:'Bayranon karong adlawa',overdue:'Lapaw sa takdang petsa',dueBreakdown:'Apil sa bayranon na ang karon ug ang nanglapaw na.',recentPayments:'Bag-ong mga bayad',open:'Tan-awa ang singlonon karon',active:'Aktibong utang',quick:'Dali nga aksyon',newDebt:'Bag-ong utang',newCustomer:'Bag-ong suki',calendar:'Kalendaryo sa singlonon',reports:'Report sa koleksyon',recent:'Bag-ong mga utang',tools:'Tools',settings:'Mga setting ug tools',appearance:'Hitsura ug pinulongan',onDevice:'Naka-save sa device',ledger:'Talaan sa singlonon'}
} as const;
export type Word=keyof typeof words.en;
export function translate(language:Language,key:Word){return words[language][key];}
export function contrast(a:string,b:string){
 const lum=(hex:string)=>{const v=hex.slice(1).match(/../g)!.map(s=>parseInt(s,16)/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);return .2126*v[0]!+.7152*v[1]!+.0722*v[2]!;};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
