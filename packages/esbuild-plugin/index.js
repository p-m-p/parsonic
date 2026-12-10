import { readFile } from 'node:fs/promises'
import cssnano from 'cssnano'
import { minify } from 'html-minifier'
import postcss from 'postcss'

/**
 * Turns native ESM CSS imports into JS CSSStyleSheet declaration imports.
 *
 * @param {{ minify?: boolean }} options
 * @returns {import('esbuild').Plugin}
 */
export function cssImports(options) {
  return {
    name: 'css-imports',
    setup(build) {
      build.onLoad({ filter: /.*/ }, async (args) => {
        if (args.with.type === 'css') {
          const plugins = []

          if (options?.minify) {
            plugins.push(cssnano())
          }

          const styles = await readFile(args.path, 'utf8')
          const { css } = await postcss(plugins).process(styles, {
            from: args.path,
          })

          return {
            contents: `const sheet = new CSSStyleSheet()
sheet.replaceSync(\`${css}\`)

export default sheet
`,
            watchFiles: [args.path],
          }
        }
      })
    },
  }
}

/**
 * Minifies the HTML content of innerHTML property assignments.
 *
 * @returns {import('esbuild').Plugin}
 */
export function htmlMinify() {
  return {
    name: 'html-minify',
    setup(build) {
      build.onLoad({ filter: /.*/ }, async (args) => {
        const fileContent = await readFile(args.path, 'utf8')
        const match = fileContent.match(/innerHTML\s*=\s*`([^`]+)`/)

        if (!match) {
          return { contents: fileContent, watchFiles: [args.path] }
        }

        let html = match[1]

        try {
          html = await minify(html, {
            collapseWhitespace: true,
            minifyCSS: true,
            minifyJS: true,
            removeComments: true,
          })
        } catch (e) {
          console.log(e)
        }

        // A function, so the $ in template expressions isn't a replacement pattern
        const contents = fileContent.replace(
          match[0],
          () => `innerHTML = \`${html}\``
        )

        return {
          contents,
          watchFiles: [args.path],
        }
      })
    },
  }
}
