import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

test('OpenAI Math содержит уникальные пути к PDF в каталоге рукописей',()=>{
  const papers=JSON.parse(readFileSync(new URL('../frontend/public/openai-math.json',import.meta.url),'utf8'))
  assert.ok(papers.length>=748)
  const paths=new Set()
  for (const [title,path] of papers) {
    assert.ok(title.trim())
    assert.match(path,/^preprints\/[\w().-]+\/[\w().-]+\.pdf$/)
    assert.ok(!path.includes('..'))
    paths.add(path)
  }
  assert.equal(paths.size,papers.length)
})
