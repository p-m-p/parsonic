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

/**
 * Diffs two formatted samples, prefixing each line with `+`, `-` or a space.
 * The new sample's path comment isn't shown as a change.
 *
 * @param {string} fromCode
 * @param {string} toCode
 * @returns {string}
 */
export function diffExamples(fromCode, toCode) {
  let from = fromCode.split('\n')
  let to = toCode.split('\n')
  let header = []
  if (pathComment.test(to[0])) {
    header = [` ${to[0]}`]
    to = to.slice(1)
    if (pathComment.test(from[0])) from = from.slice(1)
  }
  const lines = diffArrays(from, to, { comparator: isSameLine }).flatMap(
    ({ added, removed, value }) =>
      value.map((line) => (added ? '+' : removed ? '-' : ' ') + line)
  )
  return [...header, ...lines].join('\n')
}

/**
 * The code a reader copies from a fenced block. For a diff that's the new
 * code, without removed lines or markers.
 *
 * @param {string} content The fence's content
 * @param {string} [info] The fence's info string, such as `js` or `diff-js`
 * @returns {string}
 */
export function copyableCode(content, info = '') {
  return info.startsWith('diff-')
    ? content
        .split('\n')
        .filter((line) => !line.startsWith('-'))
        .map((line) => line.slice(1))
        .join('\n')
        .trim()
    : content.trim()
}
