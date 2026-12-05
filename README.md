## Back to top

Add a back to top button to any web page or scrollable container.

```html
<script
  defer
  src="https://cdn.jsdelivr.net/npm/@parsonic/back-to-top/min.js"></script>

<back-to-top></back-to-top>
```

[View the package](./packages/back-to-top) details for full usage instructions.

## Copy to clipboard

Easily add copy to clipboard functionality for text, images and other data
types.

```html
<script
  defer
  src="https://cdn.jsdelivr.net/npm/@parsonic/copy-to-clipboard/min.js"></script>

<copy-to-clipboard>
  <pre><code>pnpm add @parsonic/copy-to-clipboard</code></pre>
</copy-to-clipboard>

<copy-to-clipboard data-url="/img/awesome-pic-full.png">
  <img src="/img/awesome-pic-thumbnail.png" alt="An awesome picture" />
</copy-to-clipboard>
```

[View the package](./packages/copy-to-clipboard) details for full usage
instructions.

## Share button

Add a share button to any web page.

```html
<script
  defer
  src="https://cdn.jsdelivr.net/npm/@parsonic/share-button/min.js"></script>

<share-button></share-button>
```

[View the package](./packages/share-button) details for full usage instructions.

## Theme switch

Add a theme switcher for dark and light mode or other website themes.

```html
<script
  defer
  src="https://cdn.jsdelivr.net/npm/@parsonic/theme-switch/min.js"></script>

<theme-switch></theme-switch>
```

[View the package](./packages/theme-switch) details for full usage instructions.

## Eleventy plugin code examples

Include code samples that you lint and test in Eleventy posts, as whole files,
named regions or diffs between versions.

```js
import examples from '@parsonic/eleventy-plugin-code-examples'

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(examples)
}
```

```liquid
{% example "button/button.js", "render" %}
{% exampleDiff "button/v1.js", "button/v2.js" %}
```

[View the package](./packages/eleventy-plugin-code-examples) details for full
usage instructions.
