import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import examplesPlugin from './index.js'

// Registers the plugin with a stand-in for Eleventy's config API
function setup(options) {
  const config = { shortcodes: {}, watchTargets: [], versions: [] }
  examplesPlugin(
    {
      versionCheck: (range) => config.versions.push(range),
      addWatchTarget: (target) => config.watchTargets.push(target),
      addShortcode: (name, shortcode) => (config.shortcodes[name] = shortcode),
    },
    options
  )
  return config
}

const directory = mkdtempSync(path.join(tmpdir(), 'examples-'))
writeFileSync(
  path.join(directory, 'v1.js'),
  '// eslint-disable-next-line\nconst a = 1\n'
)
writeFileSync(
  path.join(directory, 'v2.js'),
  '// #region code\nconst a = 2\n// #endregion\n'
)

test('checks the Eleventy version and watches the directory', () => {
  const config = setup({ directory })
  assert.deepEqual(config.versions, ['>=3.0.0'])
  assert.deepEqual(config.watchTargets, [directory])
})

test('includes a sample as a fenced code block', () => {
  const { shortcodes } = setup({ directory })
  assert.equal(
    shortcodes.example('v1.js'),
    '```js\n// eslint-disable-next-line\nconst a = 1\n```'
  )
  assert.equal(shortcodes.example('v2.js', 'code'), '```js\nconst a = 2\n```')
})

test('includes a diff between two samples', () => {
  const { shortcodes } = setup({
    directory,
    filter: (line) => !line.includes('eslint-'),
  })
  assert.equal(
    shortcodes.exampleDiff('v1.js', 'v2.js'),
    '```diff-js\n-const a = 1\n+const a = 2\n```'
  )
})

test('trims a diff to the context option', () => {
  writeFileSync(path.join(directory, 'long1.js'), 'a\nb\nc\nd\n')
  writeFileSync(path.join(directory, 'long2.js'), 'a\nb\nc\nD\n')
  const { shortcodes } = setup({ directory, context: 1 })
  assert.equal(
    shortcodes.exampleDiff('long1.js', 'long2.js'),
    '```diff-js\n@@ … @@\n c\n-d\n+D\n```'
  )
})

test('names the sample when it cannot be included', () => {
  const { shortcodes } = setup({ directory })
  assert.throws(
    () => shortcodes.example('v2.js', 'missing'),
    new RegExp(`Can't include example .*v2\\.js: No region "missing"`)
  )
  assert.throws(() => shortcodes.example('nope.js'), /nope\.js: ENOENT/)
})
