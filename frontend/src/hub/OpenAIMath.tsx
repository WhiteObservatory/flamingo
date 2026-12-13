import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { тр } from '../lib/язык'
import s from '../screens/Hub.module.css'

type Paper = [title: string, path: string]
const repo = 'https://github.com/openai/math'
const raw = 'https://raw.githubusercontent.com/openai/math/main/'

// Only load the current page. Long manuscripts must not become a slide deck.
function Reader({ paper: [title, path], back }: { paper: Paper; back: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy>()
  const [number, setNumber] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let close: (() => void) | undefined
    async function open() {
      const [pdf, response] = await Promise.all([
        import('pdfjs-dist'),
        fetch(raw + path, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]) }),
      ])
      if (!response.ok) throw Error()
      const data = await response.arrayBuffer()
      if (controller.signal.aborted) return
      pdf.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
      const task = pdf.getDocument({ data, isEvalSupported: false })
      close = () => { void task.destroy() }
      const result = await task.promise
      if (!controller.signal.aborted) setDoc(result)
    }
    void open().catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => { controller.abort(); close?.() }
  }, [path])
  useEffect(() => {
    const holder = box.current
    if (!doc || !holder) return
    let cancelled = false
    let job: RenderTask | undefined
    setReady(false)
    setError(false)
    async function draw(file: PDFDocumentProxy, target: HTMLDivElement) {
      const page = await file.getPage(number)
      if (cancelled) return
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(3, 3000 / Math.max(base.width, base.height)) })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw Error()
      job = page.render({ canvasContext: ctx, viewport })
      await job.promise
      if (cancelled) return
      target.replaceChildren(canvas)
      target.scrollTo(0, 0)
      setReady(true)
      page.cleanup()
    }
    void draw(doc, holder).catch(() => { if (!cancelled) setError(true) })
    return () => { cancelled = true; job?.cancel(); holder.replaceChildren() }
  }, [doc, number])
  return <>
    <div className={s.mathBar}>
      <button onClick={back}>{тр("← К списку")}</button>
      <button aria-label={тр("Предыдущая страница")} disabled={number===1} onClick={()=>setNumber(number-1)}>←</button>
      <span>{number} / {doc?.numPages ?? '…'}</span>
      <button aria-label={тр("Следующая страница")} disabled={!doc || number===doc.numPages} onClick={()=>setNumber(number+1)}>→</button>
      <button aria-label={тр("Масштаб")} onClick={()=>setZoom(zoom===2 ? 1 : zoom+0.5)}>{zoom*100}%</button>
      <a href={repo+'/blob/main/'+path} target="_blank" rel="noreferrer">GitHub ↗</a>
    </div>
    <div className={s.mathTitle}>{title}</div>
    {!ready && <p role="status">{error ? тр("Не удалось загрузить страницу. Откройте оригинал на GitHub или выберите другую работу.") : тр("Загружаю PDF…")}</p>}
    <div className={s.mathPages} ref={box} role="img" aria-label={title+' · '+number} data-zoom={zoom}/>
  </>
}

export function OpenAIMath() {
  const [papers,setPapers] = useState<Paper[]>([])
  const [query,setQuery] = useState('')
  const [selected,select] = useState<Paper>()
  const [failed,setFailed] = useState(false)
  useEffect(()=>{
    const controller = new AbortController()
    void fetch('/openai-math.json',{signal:controller.signal})
      .then(r=>r.json()).then(data=>{if (!Array.isArray(data)) throw Error(); setPapers(data)})
      .catch(()=>{if (!controller.signal.aborted) setFailed(true)})
    return ()=>controller.abort()
  },[])
  const results = papers.filter(([title])=>title.toLowerCase().includes(query.trim().toLowerCase()))
  return <section className={s.mathShelf} aria-label="OpenAI Math">
    <div className={s.mathList} hidden={!!selected}>
      <div className={s.mathBar}>
        <strong>OpenAI Math</strong>
        <button onClick={()=>select([тр("Обзор коллекции"),'overview.pdf'])}>{тр("Обзор коллекции")} · PDF</button>
        <a href={repo} target="_blank" rel="noreferrer">GitHub ↗</a>
      </div>
      <p>{тр("Рукописи на английском языке. Степень проверки у работ различается.")}</p>
      <div className={s.mathBar}>
        <input type="search" aria-label={тр("Поиск по названию")} placeholder={тр("Поиск по названию")} value={query} onChange={e=>setQuery(e.target.value)}/>
        <span aria-live="polite">{results.length} / {papers.length}</span>
      </div>
      {!papers.length ? <p>{failed ? тр("Не удалось загрузить список. Откройте обзор коллекции.") : тр("Загружаю…")}</p> :
        !results.length ? <p>{тр("Ничего не найдено")}</p> : null}
      {results.map(item=><button className={s.mathItem} key={item[1]} onClick={()=>select(item)}>
        <span>{item[0]}</span><small>PDF</small>
      </button>)}
    </div>
    {selected && <Reader paper={selected} back={()=>select(undefined)}/>}
  </section>
}
