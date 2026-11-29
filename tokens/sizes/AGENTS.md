# sizes

One file per text size, named after the size (`<size>.json`) and listed
under the `size` modifier in `../resolver.json`: `small`, `default`
and `large` (d-122).

- A size file holds no values. `small.json` is empty, so the theme's
  `text` group applies: Small is the base type, the size of the Figma
  frames. `default.json` and `large.json` point each text style at the
  theme's group of the same name (`"{default.text.body}"`); a group
  `$extends` does not replace tokens that already exist.
- A text size changes only the font size and line height of a text style;
  `pnpm tokens:check` fails (`size`) if it changes the family, the
  weight, the letter spacing or any other token.
- Every line height, in every size, is a whole multiple of 4 px (`grid`).
  Write it as a ratio of the font size, rounded up to 4 places, so the
  browser lays out at least the whole px (d-100).
- The build emits each size other than the resolver's default as a Panda
  condition: `default` is `_textDefault`, matched by `.text-default &`.
  The app sets `text-default` or `text-large` on `<html>`, as it sets
  `dark`; `textSizeClass` in `src/foundations/text-size.ts` names
  them. Layouts still pick from the viewport width.

## Values

Font size / line height in px. Small is the base type. Default is each
Small font size times 8/7 and Large times (8/7)², rounded to a whole px
(d-122). Each line height is the multiple of 4 nearest the new size times
the Small ratio, raised by 4 until the ratio is at least 1.2 (1.4 for
body, bodyLg, bodySm and code).

The values are in the `text`, `default` and `large` groups of each theme
in `../themes/`.
