import React,{useEffect,useMemo,useRef,useState} from 'react';
import {StatusBar,useColorScheme} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {dark,light,defaultAppearance,isTheme,isLanguage,resolveTheme,translate,type ThemeChoice,type Language} from '../domain/appearance';
import {AppearanceContext} from './theme';
const key='utang.appearance.v1';
export function AppearanceProvider({children}:{children:React.ReactNode}){
 const system=useColorScheme(),[pref,setPref]=useState(defaultAppearance),[ready,setReady]=useState(false),[error,setError]=useState('');const saving=useRef(false);
 useEffect(()=>{let alive=true;void SecureStore.getItemAsync(key).then(raw=>{if(!alive||raw===null)return;const value:unknown=JSON.parse(raw);if(!value||typeof value!=='object'||!('theme' in value)||!('language' in value)||!isTheme(value.theme)||!isLanguage(value.language))throw new Error('Invalid preference.');setPref({theme:value.theme,language:value.language});}).catch(()=>{if(alive)setError('Could not load saved appearance. System defaults are used.');}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[]);
 const save=async(theme:ThemeChoice,language:Language)=>{if(!ready||saving.current)throw new Error('Appearance settings are busy. Try again.');if(!isTheme(theme)||!isLanguage(language))throw new Error('Invalid appearance settings.');saving.current=true;try{await SecureStore.setItemAsync(key,JSON.stringify({theme,language}));setPref({theme,language});setError('');}finally{saving.current=false;}};
 const mode=resolveTheme(pref.theme,system==='dark'?'dark':system==='light'?'light':null),palette=mode==='dark'?dark:light;
 const state=useMemo(()=>({palette,mode,...pref,ready,error,save,t:(k:Parameters<typeof translate>[1])=>translate(pref.language,k)}),[palette,mode,pref,ready,error]);
 return <AppearanceContext.Provider value={state}><StatusBar barStyle={mode==='dark'?'light-content':'dark-content'}/>{children}</AppearanceContext.Provider>;
}
