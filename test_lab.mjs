import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const context={};for(const file of ['site/controls.js','sheets.gs'])runInNewContext(readFileSync(file,'utf8'),context)
test('lead time and incoming orders',()=>{
 const calc=context.orderSize
 assert.equal(calc(90,30,10,5,2),155)
 assert.equal(calc(90,120,0,0,1),0)
 assert.equal(calc(90,-1,0,0,1),'—')
 assert.equal(calc(90,15,0,0,13),'—')
})
test('time zone conversion and date rollover',()=>{
 assert.match(context.slotTime('2026-01-15','10:00','Africa/Cairo'),/12:00/)
 assert.match(context.slotTime('2026-01-15','01:00','America/New_York'),/14 Jan/)
})
test('duplicate DOI and bad identifiers',()=>{
 assert.equal(context.uniquePapers([['a','10.1234/One'],['b','10.1234/one'],['c','oops']]).length,1)
})
test('test inbox blocks duplicate approvals, invalid dates and opt-outs',()=>{
 const a=['A','Sample','Plan','2026-12-17','open','Question?']
 const status=(rows,index=0,done=[])=>context.eligibility(rows,index,'2026-12-18',done)
 assert.equal(status([a]),'Approved')
 assert.equal(status([a,a],1),'Duplicate')
 assert.equal(status([a],0,['A']),'Already reviewed')
 for(const flag of ['opted out','replied'])assert.equal(status([a,[...a.slice(0,4),flag,'']]),'Suppressed')
 assert.equal(status([[...a.slice(0,3),'2026-02-31','open','Draft']]),'Check data')
 assert.equal(status([[...a.slice(0,3),'2027-01-01','open','Draft']]),'Scheduled')
})
