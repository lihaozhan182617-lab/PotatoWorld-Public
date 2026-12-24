import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'

import {join, relative, sep} from 'node:path'

const base = new URL('https://example.org/PotatoWorld-Public/')

function listFiles(dir) {
  return readdirSync(dir, {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile())
    .map(entry => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
}
const files = new Set(listFiles('dist'))

assert.deepEqual([...files].filter(f => f.startsWith('voices/')).sort(),
  ['voices/dragon.wav','voices/sources.txt','voices/yeah.wav'], 'Unexpected voice assets')
for (const entry of ['index.html','room.html','school/index.html']) {
  const html = readFileSync('dist/' + entry, 'utf8')
  for (const [,ref] of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi)) {
    const url = new URL(ref, new URL(entry, base))
    if (url.origin !== base.origin) continue
    assert(url.href.startsWith(base.href), entry + ' leaves the project path: ' + ref)
    const file = decodeURIComponent(url.pathname.slice(base.pathname.length))
    assert(files.has(url.pathname.endsWith('/') ? file + 'index.html' : file), entry + ' missing: ' + ref)
  }
}

const assets = listFiles('public')
for (const path of assets) {
  assert(files.has(path), 'Missing public asset: ' + path)
  assert(readFileSync('public/' + path).equals(readFileSync('dist/' + path)), 'Changed asset: ' + path)
}
for (const path of ['models/room33.bin','models/decor.bin','school/campus.json','school/potato.glb',
  ...Array.from({length:14}, (_,i) => 'school/campus-' + i + '.bin')]) {
  assert(files.has(path), 'Missing map resource: ' + path)
}
console.log('Pages OK:', files.size, 'files including', assets.length, 'public assets')

