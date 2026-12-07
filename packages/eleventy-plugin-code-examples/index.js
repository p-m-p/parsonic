import { readFileSync } from 'node:fs'
import path from 'node:path'
import { diffExamples, formatExample } from './format.js'

export { copyableCode } from './format.js'

const { '11ty': eleventy } = JSON.parse(
  readFileSync(new URL('package.json', import.meta.url), 'utf8')
)

const language = (file) => path.extname(file).slice(1)
const fence = (info, code) => `\`\`\`${info}\n${code}\n\`\`\``

/**
 * @typedef {object} ExamplesOptions
 * @property {string} [directory] Where samples live, relative to the project
 *   root. Defaults to `examples`.
 * @property {import('./format.js').LineFilter} [filter] Return `false` to hide
 *   a line, such as a lint directive. Runs after region markers are removed
 *   and before indentation is.
 * @property {number} [context] How many unchanged lines a diff keeps either
 *   side of each change. Defaults to every line.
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
  eleventyConfig,
  { directory = 'examples', filter, context } = {}
) {
  eleventyConfig.versionCheck(eleventy.compatibility)

  const read = (file, region) => {
    const filePath = path.join(directory, file)
    try {
      return formatExample(readFileSync(filePath, 'utf8'), {
        file,
        region,
        filter,
      })
    } catch (error) {
      throw new Error(`Can't include example ${filePath}: ${error.message}`, {
        cause: error,
      })
    }
  }

  eleventyConfig.addWatchTarget(directory)
  eleventyConfig.addShortcode('example', (file, region) =>
    fence(language(file), read(file, region))
  )
  eleventyConfig.addShortcode('exampleDiff', (fromFile, toFile, region) =>
    fence(
      `diff-${language(toFile)}`,
      diffExamples(read(fromFile, region), read(toFile, region), { context })
    )
  )
}
