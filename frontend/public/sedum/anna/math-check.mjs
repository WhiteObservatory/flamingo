import {localCheck} from './math-local.mjs'
export async function checkSteps(lines, base = ['localhost','127.0.0.1'].includes(location.hostname)
  ? location.protocol+'//'+location.hostname+':8080' : 'https://api.flamingo.plus', explain=false) {
  if (base === 'https://api.flamingo.plus' || location.hostname === 'flamingo.plus') return localCheck(lines,explain)
  try {
    const response = await fetch(base+'/api/hub/math/check', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({lines,explain}), signal:AbortSignal.timeout(6000), credentials:'omit'
    })
    if (!response.ok) throw Error()
    const {status,line,hint,solution} = await response.json()
    if (!['ok','unknown','error'].includes(status) || !hint || !Number.isInteger(line)) throw Error()
    return {status,line,solution,message:'Строка '+line+'. '+hint}
  } catch {
    return localCheck(lines,explain)
  }
}
