const test=require('node:test');const assert=require('node:assert/strict');const {makeReceipt}=require('../.test-build/receipt.js');
const p={id:12,debt_id:1,amount:50000,paid_on:'2026-12-08',kind:'regular',reversed_on:null,note:'secret'};
const d={id:1,customer_name:'Sample',description:'Cellphone',balance:250000,contact:'0917-secret'};
test('receipt labels current balance and excludes private notes and contact',()=>{const r=makeReceipt(p,d,'2026-12-09');assert.equal(r.reference,'UT-000012');assert.match(r.text,/500\.00/);assert.match(r.text,/Current remaining balance \(2026-12-09\)/);assert.doesNotMatch(r.text,/secret/);assert.match(r.text,/Not an official tax receipt/);});
test('corrected receipts and mismatched debts cannot be shared',()=>{assert.throws(()=>makeReceipt({...p,reversed_on:'2026-12-09'},d,'2026-12-09'));assert.throws(()=>makeReceipt(p,{...d,id:2},'2026-12-09'));});
