export type LineFilter = (
  line: string,
  context: {
    file: string
    region?: string
  }
) => boolean
/**
 * Keeps the lines inside a region. A region can be split into segments that
 * share a name, so code a post doesn't show can sit between them.
 *
 * @param {string[]} lines
 * @param {string} region
 * @returns {string[]}
 */
export declare function extractRegion(lines: string[], region: string): string[]
/**
 * Removes the indentation that every non-blank line shares.
 *
 * @param {string[]} lines
 * @returns {string[]}
 */
export declare function dedent(lines: string[]): string[]
/**
 * Formats the source of a sample, or a region of it, for a post: without
 * region markers, filtered lines, shared indentation or surrounding blank
 * lines.
 *
 * @param {string} source
 * @param {{ file?: string, region?: string, filter?: LineFilter }} [options]
 * @returns {string}
 */
export declare function formatExample(
  source: string,
  {
    file,
    region,
    filter,
  }?: {
    file?: string
    region?: string
    filter?: LineFilter
  }
): string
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
export declare function diffExamples(
  fromCode: string,
  toCode: string,
  {
    context,
  }?: {
    context?: number
  }
): string
/**
 * The code a reader copies from a fenced block. For a diff that's the new
 * code, without removed lines, markers or gaps.
 *
 * @param {string} content The fence's content
 * @param {string} [info] The fence's info string, such as `js` or `diff-js`
 * @returns {string}
 */
export declare function copyableCode(content: string, info?: string): string
