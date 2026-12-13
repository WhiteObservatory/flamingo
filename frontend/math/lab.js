const el = id => document.getElementById(id)
for (const tab of document.querySelectorAll('nav button')) {
  tab.onclick = () => {
    for (const other of document.querySelectorAll('nav button')) {
      other.setAttribute('aria-pressed',String(tab===other))
      el(other.dataset.page).hidden = other!==tab
    }
    if (tab.dataset.page==='cube') draw()
  }
}
let revision=0
function reset(){
  revision++
  el('explain').hidden=el('solution').hidden=true
  el('result').textContent='Запись изменена. Проверь шаги ещё раз.'
  el('result').dataset.status=''
  el('submit').disabled=false
}
el('work').oninput=reset
el('example').onclick=()=>{
  const fractions=el('example').textContent.includes('дробями')
  el('work').value=fractions?'2/4 = 1/2':'2(x + 3) = 14\n2x + 3 = 14'
  el('example').textContent=fractions?'Пример со скобками':'Пример с дробями'
  reset()
}
el('submit').onclick=()=>verify(false)
el('explain').onclick=()=>verify(true)
async function verify(explain){
  el('explain').hidden=el('solution').hidden=true
  const lines=el('work').value.trim().split('\n')
  if(!lines[0]){ el('result').textContent='Введи первое равенство.'; return }
  const ticket=++revision
  el('submit').disabled=true
  el('result').textContent='Сравниваю строки…'
  try {
    const {checkSteps}=await import(/* @vite-ignore */ '/sedum/anna/math-check.mjs')
    const result=await checkSteps(lines,import.meta.env.VITE_AUTH_URL || undefined,explain)
    if(ticket!==revision)return
    if(result.status==='ok' && /[xх]/i.test(lines[0])){
      if(!explain)el('explain').hidden=false
      else{
        el('solution').hidden=false
        el('solution').textContent=result.solution ?
          result.solution.map((x,i)=>['Условие','Раскроем скобки','Соберём члены с x слева','Разделим на коэффициент'][i]+' · '+x).join('\n') :
          'Пошаговое решение для этого случая недоступно.'
      }
    }
    el('result').textContent=result.message
    el('result').dataset.status=result.status
  } catch {
    if(ticket===revision)el('result').textContent='Проверка не загрузилась. Попробуй ещё раз.'
  } finally { if(ticket===revision)el('submit').disabled=false }
}
el('b').oninput=el('c').oninput=()=>{el('finding').textContent='Проверь новую гипотезу.'}
el('test').onclick=()=>{
  const b=el('b').valueAsNumber,c=el('c').valueAsNumber
  if(![b,c].every(x=>Number.isInteger(x)&&Math.abs(x)<=100)){
    el('finding').textContent='Выбери целые числа от −100 до 100.';return
  }
  for(let x=0;x<=20;x++){
    const left=(x+3)**2,right=x*x+b*x+c
    if(left!==right){
      el('finding').textContent='Контрпример при x = '+x+'. Слева '+left+', справа '+right+'.'
      return
    }
  }
  el('finding').textContent='Примеры совпали. Общий случай подтверждает доказательство Lean ниже. Раскрой скобки и объясни, откуда взялся коэффициент при x.'
  el('research').querySelector('details').open=true
}
fetch('/square.lean').then(r=>{if(!r.ok)throw Error();return r.text()})
  .then(t=>el('proof').textContent=t).catch(()=>el('proof').textContent='Текст доказательства не загрузился.')
const readings=[
 'Если длину окружности разделить на диаметр, получится π. Дробь 22/7 почти совпадает с этим числом. Найди более точную замену.',
 'Сравни абсолютную ошибку |π − p/q| для трёх дробей. Как меняется точность при переходе от знаменателя 106 к 113?',
 'Предложите ученику сначала выбрать дробь, а затем сравнить ошибки. Обсудите, почему три удачных приближения не доказывают общую закономерность.',
 'Показатель иррациональности π — супремум μ, для которых 0 < |π − p/q| < q^(−μ) имеет бесконечно много рациональных решений (q > 0). Сопоставьте утверждение рукописи с формальной постановкой при её наличии.'
]
el('level').onchange=el('ratio').onchange=()=>{
  el('reading').textContent=readings[el('level').selectedIndex]
  const [p,q]=el('ratio').value.split('/').map(Number)
  el('distance').textContent='Абсолютная ошибка ≈ '+Math.abs(Math.PI-p/q).toFixed(10)
}
el('level').onchange()
let loading
async function draw(){
  const n=+el('side').value
  el('volume').textContent=n+' × '+n+' × '+n+' = '+n**3+' куб. ед.'
  try{
    loading??=import('./model.js')
    const {render}=await loading
    render(el('model'),n,+el('angle').value)
  }catch{loading=null;el('model').textContent='Модель недоступна. Формула объёма работает.'}
}
el('side').oninput=el('angle').oninput=draw
el('geo').onclick=()=>{
  const box=el('embed')
  if(box.childElementCount){box.replaceChildren();el('geo').textContent='Открыть GeoGebra 3D';return}
  const frame=document.createElement('iframe')
  frame.src='https://www.geogebra.org/3d'
  frame.title='GeoGebra 3D'
  frame.referrerPolicy='no-referrer'
  box.append(frame)
  el('geo').textContent='Закрыть GeoGebra'
}
