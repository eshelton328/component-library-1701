import { defineSlotRecipe } from '@pandacss/dev'
import { focusRing } from './focus'
import { scrollAreaX } from './scroll-area'

// A table of records in a section panel, as the Projects frames draw it
// (Ideas D08 262:174-262:461, QA D06). The panel is the caller's Panel
// section (12 by 16 inside a 1 px border); in it the table sits in a 1 px
// border.default frame with radius lg (Figma 10), and the pager 12 under it.
// - head: Medium 13/16 (labelSm) fg.default, 8 by 12, over a 1 px line; a
//   sortable head is a button with its sort mark 4 after the label, 12 px.
// - rows: Regular 12/16 (small) fg.muted, 8 by 12, centred on the row's
//   height, a 1 px line under each row but the last.
// A table wider than its panel scrolls sideways in the frame.
export const dataTable = defineSlotRecipe({
  className: 'data-table',
  jsx: ['DataTable'],
  staticCss: ['*'],
  slots: ['root', 'frame', 'table', 'headCell', 'sort', 'row', 'cell', 'status'],
  base: {
    root: { display: 'flex', flexDirection: 'column', gap: '12', minW: '0' },
    frame: {
      minW: '0',
      overflowX: 'auto',
      ...scrollAreaX,
      borderWidth: 'default',
      borderStyle: 'solid',
      borderColor: 'border.default',
      borderRadius: 'lg',
      // The frame takes the focus, so the arrow keys scroll a wide table (Safari does not focus a box that scrolls).
      outline: 'none',
      [focusRing]: { outlineWidth: 'strong', outlineStyle: 'solid', outlineColor: 'border.focus', outlineOffset: '2' },
    },
    table: { w: '100%', borderCollapse: 'collapse', textStyle: 'small', color: 'fg.muted' },
    headCell: {
      py: '8',
      px: '12',
      textStyle: 'labelSm',
      color: 'fg.default',
      textAlign: 'start',
      whiteSpace: 'nowrap',
      borderBottomWidth: 'default',
      borderBottomStyle: 'solid',
      borderBottomColor: 'border.default',
      '&[data-align=end]': { textAlign: 'end' },
      '&[data-width=fill]': { w: '100%' },
    },
    sort: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4',
      p: '0',
      bg: 'transparent',
      border: 'none',
      color: 'inherit',
      font: 'inherit',
      cursor: 'pointer',
      outline: 'none',
      borderRadius: 'sm',
      [focusRing]: { outlineWidth: 'strong', outlineStyle: 'solid', outlineColor: 'border.focus' },
      '& svg': { width: 'icon.12!', height: 'icon.12!', color: 'fg.muted' },
      '&[data-dir=asc] svg': { transform: 'scaleY(-1)' },
    },
    row: {
      '&:not(:last-child)': { borderBottomWidth: 'default', borderBottomStyle: 'solid', borderBottomColor: 'border.default' },
    },
    cell: {
      py: '8',
      px: '12',
      textAlign: 'start',
      verticalAlign: 'middle',
      '&[data-align=end]': { textAlign: 'end' },
    },
    status: { textStyle: 'small', color: 'fg.muted', '&:not(:empty)': { py: '12', px: '12' } },
  },
  variants: {
    // The page's size: it picks the Pager's size; the table draws the same on each.
    layout: { desktop: {}, tablet: {}, phone: {} },
  },
  defaultVariants: { layout: 'desktop' },
})
