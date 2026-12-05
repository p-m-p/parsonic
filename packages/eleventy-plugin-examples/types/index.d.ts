export { copyableCode } from './format.js'
export type ExamplesOptions = {
  /**
   * Where samples live, relative to the project
   * root. Defaults to `examples`.
   */
  directory?: string
  /**
   * Return `false` to hide
   * a line, such as a lint directive. Runs after region markers are removed
   * and before indentation is.
   */
  filter?: import('./format.js').LineFilter
}
/**
 * @typedef {object} ExamplesOptions
 * @property {string} [directory] Where samples live, relative to the project
 *   root. Defaults to `examples`.
 * @property {import('./format.js').LineFilter} [filter] Return `false` to hide
 *   a line, such as a lint directive. Runs after region markers are removed
 *   and before indentation is.
 */
/**
 * Includes code samples kept in their own files, so they can be linted,
 * type-checked and tested, in Markdown as fenced code blocks.
 *
 * - `{% example "<file>", "<region>" %}` includes a whole file, or the code
 *   between `#region <name>` and `#endregion` comments.
 * - `{% exampleDiff "<from>", "<to>", "<region>" %}` shows a sample as a diff
 *   from an earlier one, like a code review.
 *
 * @param {any} eleventyConfig
 * @param {ExamplesOptions} [options]
 */
export default function examplesPlugin(
  eleventyConfig: any,
  { directory, filter }?: ExamplesOptions
): void
