import test from 'node:test'
import assert from 'node:assert/strict'
import {validFractionPair} from '../frontend/public/sedum/anna/tutor-lesson.mjs'
test('Анна сверяет пары дробей до объяснения',()=>{
 const pair={n:2,d:6,base:'1/3',wholeGroups:3}
 assert.ok(validFractionPair(pair))
 for(const base of ['1/2','1/0','-1/3','3','2/3']) assert.ok(!validFractionPair({...pair,base}))
})

import {localCheck} from '../frontend/public/sedum/anna/math-local.mjs'
test('Проверка без сети распознаёт ошибку раскрытия скобок',()=>{
  const bad=localCheck(['2(x+3)=14','2x+3=14','x=4'],true)
  assert.equal(bad.status,'error')
  assert.equal(bad.line,2)
  assert.equal(bad.solution,undefined)
})
test('Точные дроби и равносильные шаги',()=>{
  for (const [first,root] of [['2(x+3)=14','4'],['х/3=1/9','1/3'],['3x=-1','-1/3'],['x+2=2x+5','-3']]) {
    const ok=localCheck([first,'x='+root],true)
    assert.equal(ok.solution.at(-1),'x = '+root)
  }
  assert.equal(localCheck(['2/4=1/2']).status,'ok')
  assert.equal(localCheck(['2/4=1/3']).status,'error')
  assert.equal(localCheck(['x=x','0=1']).status,'error')
})
test('Не принимаем некорректный ввод и нелинейные выражения',()=>{
  for(const s of ['1/0=1','x/x=1','x**2=4','x*x=4','a=3','x+()=1','x=','2//3=0','2=3=4','2^4=16','1 2=12'])
    assert.equal(localCheck([s]).status,'unknown',s)
})
