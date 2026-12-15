import {assertMoney,money} from './ledger';
// Quote only: flat rate over the entire agreed term, not an annual/monthly APR.
// Integer centavos and basis points avoid binary rounding of fractional pesos.
export function interestQuote(principalText:string,rateText:string){
 const principal=money(principalText);if(principal<=0)throw new Error('Enter the amount to lend.');
 const rate=rateText.trim();if(!/^\d{1,3}(\.\d{1,2})?$/.test(rate))throw new Error('Enter a valid interest percentage, up to two decimals.');
 const [whole,fraction='']=rate.split('.');const bps=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 const numerator=principal*bps;if(!Number.isSafeInteger(numerator))throw new Error('Quote is outside the supported range.');
 const interest=Math.floor((numerator+5000)/10000);const total=principal+interest;assertMoney(total);return {principal,interest,total};
}
