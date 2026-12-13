// Each linear expression represents (a*x + b)/d. Keep integers exact.
function linear(a, b, d = 1n) {
  if (!d) throw new RangeError()
  if (d < 0n) return linear(-a, -b, -d)
  return {a, b, d}
}
function add(p, q, sign = 1n) {
  return linear(p.a*q.d + sign*q.a*p.d, p.b*q.d + sign*q.b*p.d, p.d*q.d)
}
function product(p, q, divide) {
  if (divide && q.a || p.a && q.a) throw new RangeError()
  if (divide) return linear(p.a*q.d, p.b*q.d, p.d*q.b)
  return linear(p.a*q.b + p.b*q.a, p.b*q.b, p.d*q.d)
}
function fraction(n, d) {
  if (d < 0n) return fraction(-n, -d)
  let a = n < 0n ? -n : n, b = d
  while (b) [a,b] = [b,a%b]
  return d === a ? String(n/a) : String(n/a)+'/'+String(d/a)
}
function parse(raw) {
  const s = raw.trim().toLowerCase().replaceAll('х','x').replace(/[×·]/g,'*')
    .replaceAll('−','-').replaceAll('÷','/')
  if (!/^[0-9x ()+*/-]{1,80}$/.test(s)) throw new SyntaxError()
  const tokens = s.replace(/([0-9)])(?=[x(])/g,'$1*').match(/\d+|[^ ]/g)
  let i = 0
  function atom() {
    const t = tokens[i++]
    if (t === 'x') return linear(1n,0n)
    if (t === '+') return atom()
    if (t === '-') return product(linear(0n,-1n),atom(),false)
    if (t === '(') {
      const p = sum()
      if (tokens[i++] !== ')') throw new SyntaxError()
      return p
    }
    if (!/^\d+$/.test(t) || Number(t)>1000000) throw new SyntaxError()
    return linear(0n,BigInt(t))
  }
  function term() {
    let v = atom()
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++]
      v = product(v,atom(),op === '/')
    }
    return v
  }
  function sum() {
    let v = term()
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++]
      v = add(v,term(),op === '+' ? 1n : -1n)
    }
    return v
  }
  const v = sum()
  if (i !== tokens.length) throw new SyntaxError()
  return v
}
function equation(line) {
  const sides = line.split('=')
  if (line.length>160 || sides.length!==2) throw new SyntaxError()
  const [left,right] = sides.map(parse)
  const {a,b,d} = add(left,right,-1n)
  const root = a ? fraction(-b,a) : b ? 'none' : 'all'
  return {left,right,a,b,d,root}
}
function expanded({a,b,d}) {
  if (!a) return fraction(b,d)
  const x = a===d ? 'x' : a===-d ? '-x' : fraction(a,d)+'*x'
  return b ? x+(b<0n?'':'+')+fraction(b,d) : x
}
export function localCheck(lines, explain=false) {
  let line=1, first, last
  const result=(status,hint)=>({status,line,message:'Строка '+line+'. '+hint})
  if (!Array.isArray(lines) || !lines.length || lines.length>12)
    return result('unknown','Нужно от 1 до 12 строк.')
  for (const text of lines) {
    try { last=equation(text) }
    catch { return result('unknown','Проверь запись линейного равенства, скобки и знаменатели.') }
    if (!first) {
      first=last
      if (first.root==='none' && !/[xх]/i.test(text))
        return result('error','Левая и правая части разные. Попробуй привести дроби к общему знаменателю.')
    } else if (first.root!==last.root) {
      return result('error',/\d\s*\(/.test(lines[line-2]) && !text.includes('(')
        ? 'Множитель перед скобкой относится к каждому слагаемому. Что получилось со вторым?'
        : 'Множество решений изменилось. Проверь обе стороны равенства.')
    }
    line++
  }
  line--
  const {a,b,d,root,left,right}=first
  if (root==='all') return result('ok',lines.some(t=>/[xх]/i.test(t))?'Подходит любое x.':'Равенство верно.')
  if (root==='none') return result('ok','Уравнение не имеет решений.')
  const out=result('ok',/^\s*[xх]\s*=/i.test(lines[line-1]) && !last.right.a
    ? 'Решение проверено подстановкой в исходное уравнение.'
    : 'Равенства равносильны. Попробуй оставить x отдельно.')
  if (explain) {
    const steps=[lines[0],expanded(left)+' = '+expanded(right),fraction(a,d)+'*x = '+fraction(-b,d),'x = '+root]
    try { if (steps.every(t=>equation(t).root===root)) out.solution=steps }
    catch { /* A generated coefficient can exceed input limits. */ }
  }
  return out
}
