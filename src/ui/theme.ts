import {createContext,useContext,useMemo} from 'react';
import {light,defaultAppearance,translate,type Palette,type Language,type ThemeChoice,type Word} from '../domain/appearance';
export {type Palette};
export const space={xs:4,sm:8,md:12,lg:16,xl:24,xxl:32} as const;
export const radius={control:14,card:20,sheet:28} as const;
export const touch=52;
export const typography={body:16,helper:14,label:16,action:18,heading:28,balance:34} as const;
export type AppearanceState={palette:Palette;mode:'light'|'dark';theme:ThemeChoice;language:Language;ready:boolean;error:string;save:(theme:ThemeChoice,language:Language)=>Promise<void>;t:(key:Word)=>string};
export const AppearanceContext=createContext<AppearanceState>({palette:light,mode:'light',...defaultAppearance,ready:false,error:'',save:async()=>{throw new Error('Appearance settings unavailable.');},t:key=>translate('en',key)});
export function useAppearance(){return useContext(AppearanceContext);}
export function useStyles<T>(factory:(palette:Palette)=>T){const {palette}=useAppearance();return useMemo(()=>factory(palette),[factory,palette]);}
