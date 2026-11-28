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
// - A row that opens: its first cell's link or button covers the row
//   (`::after`), so a click anywhere on it opens the row; the row action
//   sits over that cover, so its tap never opens the row.
// - The row action cell is rowAction wide (92) with a pointer and
//   rowActionTouch (108) on a tablet or phone (QA D06 256:222, T06b 257:171).
// A table wider than its panel scrolls sideways in the frame.
export const dataTable = defineSlotRecipe({
  className: 'data-table',
  jsx: ['DataTable', 'DataTableTitle'],
  staticCss: ['*'],
  slots: ['root', 'frame', 'table', 'headCell', 'sort', 'row', 'cell', 'content', 'open', 'action', 'status', 'title', 'detail', 'hidden'],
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
      // A stacking context, so the row action's z-index stays under the library's menus and dialogs.
      isolation: 'isolate',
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
      position: 'relative',
      '&:not(:last-child)': { borderBottomWidth: 'default', borderBottomStyle: 'solid', borderBottomColor: 'border.default' },
      '&:has(.data-table__open)': { cursor: 'pointer', _hover: { bg: 'surface.selected' } },
      // The keyboard focus of the row's link or button rings the whole row.
      // The same condition as `focusRing`, on the row's link or button.
      '&:has(.data-table__open:is(:focus-visible, [data-focus-visible]):not([data-focus-quiet]))': { outlineWidth: 'strong', outlineStyle: 'solid', outlineColor: 'border.focus' },
    },
    cell: {
      py: '8',
      px: '12',
      textAlign: 'start',
      verticalAlign: 'middle',
      '&[data-align=end]': { textAlign: 'end' },
    },
    // The first cell's content: presses go through it to the opener's cover, except on a control in it.
    content: {
      display: 'block',
      pointerEvents: 'none',
      '& :is(a, button, input, select, textarea, [tabindex])': { pointerEvents: 'auto', position: 'relative', zIndex: '1' },
    },
    // The opener: empty, named by the content, with a cover over the row.
    open: {
      display: 'block',
      p: '0',
      bg: 'transparent',
      border: 'none',
      cursor: 'pointer',
      outline: 'none',
      WebkitTapHighlightColor: 'transparent',
      _after: { content: '""', position: 'absolute', inset: '0' },
    },
    action: {
      position: 'relative',
      zIndex: '1',
      py: '8',
      px: '12',
      textAlign: 'end',
      // Presses on the cell's padding, or on a row with no action, go through to the row's cover.
      pointerEvents: 'none',
      '& > *': { w: '100%', pointerEvents: 'auto' },
    },
    status: { textStyle: 'small', color: 'fg.muted', '&:not(:empty)': { py: '12', px: '12' } },
    title: { display: 'block', textStyle: 'bodySm', color: 'fg.default' },
    detail: { display: 'block', mt: '2', textStyle: 'small', color: 'fg.muted' },
    hidden: { srOnly: true },
  },
  variants: {
    layout: {
      desktop: { action: { '& > *': { w: 'shell.rowAction' } } },
      tablet: { action: { '& > *': { w: 'shell.rowActionTouch' } } },
      phone: { action: { '& > *': { w: 'shell.rowActionTouch' } } },
    },
  },
  defaultVariants: { layout: 'desktop' },
})
