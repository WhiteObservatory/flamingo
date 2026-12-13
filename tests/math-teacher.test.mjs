import test from 'node:test'
import assert from 'node:assert/strict'
import {validFractionPair} from '../frontend/public/sedum/anna/tutor-lesson.mjs'
test('Анна сверяет пары дробей до объяснения',()=>{
 const pair={n:2,d:6,base:'1/3',wholeGroups:3}
 assert.ok(validFractionPair(pair))
 for(const base of ['1/2','1/0','-1/3','3','2/3']) assert.ok(!validFractionPair({...pair,base}))
})
