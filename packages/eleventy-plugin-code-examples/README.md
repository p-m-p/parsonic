# Eleventy plugin code examples

Keep the code samples for your posts in their own files, where you can lint,
type-check and test them, and include them in Markdown as fenced code blocks. A
post can't show code that doesn't parse or pass its tests, because the code it
shows is the code that runs.

- Include a whole file, or a named region of it
- Show how a sample changed from an earlier one as a diff, like a code review
- Hide lines that only matter to your tools, such as lint directives

## Installation

```sh
pnpm add -D @parsonic/eleventy-plugin-code-examples
```

The plugin needs Eleventy 3 or later.

```js
// eleventy.config.js
import examples from '@parsonic/eleventy-plugin-code-examples'

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(examples)
}
```

## Including samples

Samples live in an `examples` directory at the root of the project. Include a
whole file with the `example` shortcode, giving its path from that directory.

```liquid
{% example "button/button.js" %}
```

The shortcode outputs a fenced code block with the file extension as its
language, so the syntax highlighter you already use highlights it.

### Regions

Mark the code a post shows with `#region` and `#endregion` comments, the same
markers that VS Code and other editors fold. Line, block and HTML comments all
work.

```js
// examples/button/button.js
import { LitElement, html } from 'lit'

export class MyButton extends LitElement {
  // #region render
  render() {
    return html`<button><slot></slot></button>`
  }
  // #endregion
}
```

Then name the region in the shortcode.

```liquid
{% example "button/button.js", "render" %}
```

The block contains the region without its markers or the indentation its lines
share. Segments with the same name join up, so a region can skip code in the
middle, such as setup the post doesn't need.

```js
// #region class
export class MyButton extends LitElement {
  // #endregion
  static styles = buttonStyles
  // #region class

  render() {
    return html`<button><slot></slot></button>`
  }
}
// #endregion
```

## Diffs

When a sample builds on an earlier one, show what changed with `exampleDiff`. It
takes the earlier file, the later file and an optional region that both files
share.

```liquid
{% exampleDiff "button/v1.js", "button/v2.js", "render" %}
```

The shortcode outputs a `diff-<language>` code block, with each line marked as
added, removed or unchanged. A line that only changed indentation counts as
unchanged, so wrapping code in a new block only shows the new lines. Lines that
are only punctuation, like a closing brace, have to match exactly, so braces
don't pair up across different blocks. If both files start with a comment naming
the file, such as `// button/v2.js`, the plugin shows the later one as
unchanged.

[`@11ty/eleventy-plugin-syntaxhighlight`][syntaxhighlight] highlights the code
in a diff block as the sample's language and marks each line. Syntax themes
colour the `+` and `-` markers but usually not the whole line, so add styles for
the line backgrounds.

```css
pre[class*='language-diff-'] > code {
  display: block;
  min-width: 100%;
  width: max-content;
}

pre[class*='language-diff-'] .token.unchanged:not(.prefix),
pre[class*='language-diff-'] .token.inserted-sign,
pre[class*='language-diff-'] .token.deleted-sign {
  color: inherit;
  display: block;
}

pre[class*='language-diff-'] .token.inserted-sign {
  background: rgb(171 227 56 / 15%);
}

pre[class*='language-diff-'] .token.deleted-sign {
  background: rgb(255 160 122 / 15%);
}
```

## Options

```js
eleventyConfig.addPlugin(examples, {
  directory: 'examples',
  filter: (line, { file, region }) => true,
  context: undefined,
})
```

### `directory`

Where samples live, relative to the project root. Defaults to `examples`.
Eleventy watches it, so changing a sample rebuilds the posts that use it.

### `filter`

Called for each line of a sample, with the sample's file and region. Return
`false` to hide the line. It runs after the plugin removes region markers and
before it removes shared indentation, and it applies to both files in a diff.

Use it to hide comments that only matter to your tools.

```js
eleventyConfig.addPlugin(examples, {
  filter: (line) => !/^\s*\/\/\s*(eslint-|prettier-ignore)/.test(line),
})
```

To keep a directive in a sample, use the form that sits at the end of a line,
such as `// eslint-disable-line`, or check the file in the filter.

### `context`

How many unchanged lines a diff keeps either side of each change, like a unified
diff on GitHub. Defaults to every line, so a diff shows the whole sample.

```js
eleventyConfig.addPlugin(examples, { context: 3 })
```

Each run of lines a diff leaves out becomes an `@@ … @@` line, which syntax
highlighters mark as a `coord` token. A run of one line is shown instead, as the
marker would take its place. Style the marker so it reads as a gap rather than
code.

```css
pre[class*='language-diff-'] .token.coord {
  color: gray;
  display: block;
}
```

## Copy buttons

A copy button on a diff should copy the new code, not the `+` and `-` markers,
the removed lines or the gap markers. `copyableCode` returns the code to copy
from a fenced block's content and language.

```js
import examples, { copyableCode } from '@parsonic/eleventy-plugin-code-examples'

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(examples)

  eleventyConfig.amendLibrary('md', (md) => {
    const render = md.renderer.rules.fence
    md.renderer.rules.fence = (tokens, index, ...rest) => {
      const { content, info } = tokens[index]
      const code = md.utils.escapeHtml(copyableCode(content, info))
      return `<copy-to-clipboard data-text="${code}">${render(tokens, index, ...rest)}</copy-to-clipboard>`
    }
  })
}
```

## Limitations

The shortcodes output Markdown, so they work in Markdown templates that Eleventy
processes with a template language first, which it does by default. In a
Nunjucks or HTML template, or with `templateEngineOverride: md`, they don't
output highlighted code.

[syntaxhighlight]: https://www.11ty.dev/docs/plugins/syntaxhighlight/
