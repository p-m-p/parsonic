import { diffArrays } from 'diff'

/**
 * Decides whether a line of a sample appears in a post.
 *
 * @callback LineFilter
 * @param {string} line
 * @param {{ file: string, region?: string }} context
 * @returns {boolean}
 */

// Matches `// #region name`, `/* #region name */` and `<!-- #region name -->`
const regionMarker = (line) =>
  line.match(
    /^\s*(?:\/\/|\/\*|<!--)\s*#(region|endregion)\b\s*(.*?)\s*(?:\*\/|-->)?$/
  )
// A comment naming the file, such as `// order-entry/port.ts`
const pathComment = /^\/\/ [\w./-]+\.\w+$/

/**
 * Keeps the lines inside a region. A region can be split into segments that
 * share a name, so code a post doesn't show can sit between them.
 *
 * @param {string[]} lines
 * @param {string} region
 * @returns {string[]}
 */
export function extractRegion(lines, region) {
  let isInRegion = false
  const regionLines = lines.filter((line) => {
    const marker = regionMarker(line)
    if (marker?.[1] === 'region' && marker[2] === region) isInRegion = true
    if (marker?.[1] === 'endregion') isInRegion = false
    return isInRegion
  })
  if (regionLines.length === 0) throw new Error(`No region "${region}"`)
  return regionLines
}

/**
 * Removes the indentation that every non-blank line shares.
 *
 * @param {string[]} lines
 * @returns {string[]}
 */
export function dedent(lines) {
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.search(/\S/))
  const indent = indents.length > 0 ? Math.min(...indents) : 0
  return lines.map((line) => line.slice(indent))
}

/**
 * Formats the source of a sample, or a region of it, for a post: without
 * region markers, filtered lines, shared indentation or surrounding blank
 * lines.
 *
 * @param {string} source
 * @param {{ file?: string, region?: string, filter?: LineFilter }} [options]
 * @returns {string}
 */
export function formatExample(source, { file = '', region, filter } = {}) {
  let lines = source.split('\n')
  if (region) lines = extractRegion(lines, region)
  lines = lines.filter((line) => !regionMarker(line))
  if (filter) lines = lines.filter((line) => filter(line, { file, region }))
  return dedent(lines)
    .join('\n')
    .replaceAll(/^\s*\n|\s+$/g, '')
}

// Lines match when only their indentation changed, unless they're just
// punctuation, like a closing brace, which could belong to any block
const isSameLine = (a, b) => a === b || (a.trim() === b.trim() && /\w/.test(a))

// Marks unchanged lines left out of a diff
const gap = '@@ … @@'

/**
 * Keeps the lines within `context` lines of a change, and marks each run of
 * lines left out with a gap. A run of one line is shown, as a gap marker would
 * take its place anyway.
 *
 * @param {string[]} lines Diff lines, prefixed with `+`, `-` or a space
 * @param {number} context
 * @returns {string[]}
 */
function trimContext(lines, context) {
  const changes = lines.flatMap((line, index) =>
    line.startsWith(' ') ? [] : [index]
  )
  if (changes.length === 0) return lines
  const isNearChange = (index) =>
    changes.some((change) => Math.abs(change - index) <= context)
  const trimmed = []
  let skipped = []
  const flush = () => {
    trimmed.push(...(skipped.length > 1 ? [gap] : skipped))
    skipped = []
  }
  for (const [index, line] of lines.entries()) {
    if (isNearChange(index)) {
      flush()
      trimmed.push(line)
    } else {
      skipped.push(line)
    }
  }
  flush()
  return trimmed
}

/**
 * Diffs two formatted samples, prefixing each line with `+`, `-` or a space.
 * The new sample's path comment isn't shown as a change. With `context`, only
 * that many unchanged lines are kept either side of each change, like a
 * unified diff.
 *
 * @param {string} fromCode
 * @param {string} toCode
 * @param {{ context?: number }} [options]
 * @returns {string}
 */
export function diffExamples(fromCode, toCode, { context } = {}) {
  let from = fromCode.split('\n')
  let to = toCode.split('\n')
  let header = []
  if (pathComment.test(to[0])) {
    header = [` ${to[0]}`]
    to = to.slice(1)
    if (pathComment.test(from[0])) from = from.slice(1)
  }
  let lines = diffArrays(from, to, { comparator: isSameLine }).flatMap(
    ({ added, removed, value }) =>
      value.map((line) => (added ? '+' : removed ? '-' : ' ') + line)
  )
  if (context !== undefined) lines = trimContext(lines, context)
  return [...header, ...lines].join('\n')
}

/**
 * The code a reader copies from a fenced block. For a diff that's the new
 * code, without removed lines, markers or gaps.
 *
 * @param {string} content The fence's content
 * @param {string} [info] The fence's info string, such as `js` or `diff-js`
 * @returns {string}
 */
export function copyableCode(content, info = '') {
  return info.startsWith('diff-')
    ? content
        .split('\n')
        .filter((line) => !line.startsWith('-') && line !== gap)
        .map((line) => line.slice(1))
        .join('\n')
        .trim()
    : content.trim()
}
