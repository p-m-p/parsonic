import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  copyableCode,
  dedent,
  diffExamples,
  extractRegion,
  formatExample,
} from './format.js'

const lines = (...values) => values.join('\n')

describe('extractRegion', () => {
  test('keeps the lines in a named region', () => {
    const source = [
      'a',
      '// #region one',
      'b',
      '// #endregion',
      '/* #region two */',
      'c',
      '/* #endregion */',
    ]
    assert.deepEqual(extractRegion(source, 'two'), ['/* #region two */', 'c'])
  })

  test('joins a region split into segments', () => {
    const source = [
      '<!-- #region markup -->',
      '<a>',
      '<!-- #endregion -->',
      'hidden',
      '<!-- #region markup -->',
      '</a>',
      '<!-- #endregion -->',
    ]
    assert.deepEqual(
      extractRegion(source, 'markup').filter((line) => !line.includes('#')),
      ['<a>', '</a>']
    )
  })

  test('throws for a missing region', () => {
    assert.throws(() => extractRegion(['a'], 'missing'), /No region "missing"/)
  })
})

describe('dedent', () => {
  test('removes the shared indentation and ignores blank lines', () => {
    assert.deepEqual(dedent(['    a', '', '      b']), ['a', '', '  b'])
  })

  test('handles no lines', () => {
    assert.deepEqual(dedent([]), [])
  })
})

describe('formatExample', () => {
  test('returns a whole file without surrounding blank lines', () => {
    assert.equal(formatExample(lines('', 'a();', '', '')), 'a();')
  })

  test('returns a region without markers or shared indentation', () => {
    const source = lines(
      'class A {',
      '  // #region method',
      '  b() {',
      '    return 1;',
      '  }',
      '  // #endregion',
      '}'
    )
    assert.equal(
      formatExample(source, { region: 'method' }),
      lines('b() {', '  return 1;', '}')
    )
  })

  test('hides lines the filter rejects, with the file and region', () => {
    const contexts = []
    const filter = (line, context) => {
      contexts.push(context)
      return !line.includes('eslint-')
    }
    const source = lines(
      '// #region a',
      '  // eslint-disable-next-line',
      '  a();',
      '// #endregion'
    )
    assert.equal(
      formatExample(source, { file: 'a.js', region: 'a', filter }),
      'a();'
    )
    assert.deepEqual(contexts[0], { file: 'a.js', region: 'a' })
  })

  test('keeps every line without a filter', () => {
    assert.equal(
      formatExample(lines('// eslint-disable-next-line', 'a();')),
      lines('// eslint-disable-next-line', 'a();')
    )
  })
})

describe('diffExamples', () => {
  test('marks added, removed and unchanged lines', () => {
    assert.equal(
      diffExamples(lines('a', 'b'), lines('a', 'c')),
      lines(' a', '-b', '+c')
    )
  })

  test('treats re-indented lines with words as unchanged', () => {
    assert.equal(
      diffExamples(
        lines('<li>', '</li>'),
        lines('<ul>', '  <li>', '  </li>', '</ul>')
      ),
      lines('+<ul>', '   <li>', '   </li>', '+</ul>')
    )
  })

  test('only matches punctuation lines with the same indentation', () => {
    assert.equal(
      diffExamples(lines('a {', '  }', '}'), lines('a {', '}')),
      lines(' a {', '-  }', ' }')
    )
  })

  test("keeps the new file's path comment as unchanged", () => {
    assert.equal(
      diffExamples(lines('// old/a.ts', 'a'), lines('// new/a.ts', 'a')),
      lines(' // new/a.ts', ' a')
    )
  })

  test('keeps the context around each change and marks the gaps', () => {
    const from = lines('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h')
    const to = lines('a', 'b', 'c', 'D', 'e', 'f', 'g', 'h')
    assert.equal(
      diffExamples(from, to, { context: 1 }),
      lines('@@ … @@', ' c', '-d', '+D', ' e', '@@ … @@')
    )
  })

  test('shows a gap of one line rather than marking it', () => {
    const from = lines('a', 'b', 'c', 'd', 'e')
    const to = lines('A', 'b', 'c', 'd', 'E')
    assert.equal(
      diffExamples(from, to, { context: 1 }),
      lines('-a', '+A', ' b', ' c', ' d', '-e', '+E')
    )
  })

  test('keeps the path comment above a gap', () => {
    const from = lines('// a.ts', 'a', 'b', 'c', 'd')
    const to = lines('// a.ts', 'a', 'b', 'c', 'D')
    assert.equal(
      diffExamples(from, to, { context: 1 }),
      lines(' // a.ts', '@@ … @@', ' c', '-d', '+D')
    )
  })

  test('shows every line when nothing changed', () => {
    assert.equal(
      diffExamples(lines('a', 'b', 'c'), lines('a', 'b', 'c'), { context: 0 }),
      lines(' a', ' b', ' c')
    )
  })
})

describe('copyableCode', () => {
  test('copies plain code as it is', () => {
    assert.equal(copyableCode('a\n', 'js'), 'a')
  })

  test('copies the new code from a diff', () => {
    assert.equal(copyableCode(lines(' a', '-b', '+c', ''), 'diff-js'), 'a\nc')
  })

  test('leaves the gap markers out of a diff', () => {
    assert.equal(
      copyableCode(lines('@@ … @@', ' a', '+b', '@@ … @@'), 'diff-js'),
      'a\nb'
    )
  })
})
