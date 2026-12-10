import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { htmlMinify } from './index.js'

// Bundles a module that sets innerHTML from a template literal
async function bundle(source) {
  const dir = mkdtempSync(path.join(tmpdir(), 'html-minify-'))
  const entry = path.join(dir, 'component.js')
  writeFileSync(entry, source)

  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    plugins: [htmlMinify()],
  })

  return result.outputFiles[0].text
}

test('minifies the HTML in an innerHTML template', async () => {
  const output = await bundle(`
    const template = document.createElement('template')
    template.innerHTML = \`
      <!-- The switch -->
      <div   part="switch">
        <button>Light</button>
      </div>
    \`
  `)

  assert.match(output, /<div part="switch"><button>Light<\/button><\/div>/)
  assert.doesNotMatch(output, /The switch/)
})

test('keeps the expressions in an innerHTML template', async () => {
  const output = await bundle(`
    const label = 'Theme'
    const template = document.createElement('template')
    template.innerHTML = \`
      <div aria-label="\${label}">
        <button>\${label}</button>
      </div>
    \`
  `)

  assert.match(
    output,
    /<div aria-label="\$\{label\}"><button>\$\{label\}<\/button><\/div>/
  )
})
