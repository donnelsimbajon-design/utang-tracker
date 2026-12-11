const test=require('node:test');const assert=require('node:assert/strict');const {dashboardActivity}=require('../.test-build/dashboard.js');
test('dashboard separates arrears and today, excludes future and paid rows, and shows three latest valid receipts',()=>{
 const dues=[{dueDate:'2026-12-10',balance:15000},{dueDate:'2026-12-11',balance:20000},{dueDate:'2026-12-12',balance:30000},{dueDate:'2026-12-01',balance:0}];
 const payments=[{id:1,paid_on:'2026-12-01',reversed_on:null},{id:2,paid_on:'2026-12-10',reversed_on:null},{id:3,paid_on:'2026-12-11',reversed_on:'2026-12-11'},{id:4,paid_on:'2026-12-11',reversed_on:null},{id:5,paid_on:'2026-12-11',reversed_on:null},{id:6,paid_on:'2026-12-12',reversed_on:null}];
 const result=dashboardActivity(dues,payments,'2026-12-11');assert.equal(result.overdue,15000);assert.equal(result.dueToday,20000);assert.deepEqual(result.recent.map(x=>x.id),[5,4,2]);assert.equal(payments[0].id,1);
});
test('empty dashboard has zero amounts and no activity',()=>assert.deepEqual(dashboardActivity([],[],'2026-12-11'),{overdue:0,dueToday:0,recent:[]}));
