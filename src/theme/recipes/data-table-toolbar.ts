import { defineSlotRecipe } from '@pandacss/dev'

// The row over a data table: the search, the filter chips and, at the end,
// the page's own controls (Sort and Filter menus, a view switch, a legend).
// Desktop (Projects Ideas D08 262:141, QA D06): the 320 px search, 12 px,
// then the chips in one row that scrolls, and the end controls last. Tablet
// and phone (M08, M06; T06 has the same order): the search takes the row
// with the end controls after it, and the chips go on their own row under
// it, 12 below. Figma's 13 px between the two rows takes 12 (d-100).
export const dataTableToolbar = defineSlotRecipe({
  className: 'data-table-toolbar',
  jsx: ['DataTableToolbar'],
  staticCss: ['*'],
  slots: ['root', 'search', 'chips', 'end'],
  base: {
    root: { display: 'flex', alignItems: 'center', gap: '12', minW: '0' },
    search: { minW: '0' },
    // The chip row scrolls inside its slot, so the page never scrolls sideways.
    chips: { minW: '0' },
    end: { display: 'flex', alignItems: 'center', gap: '8', flexShrink: '0', ms: 'auto' },
  },
  variants: {
    layout: {
      desktop: {
        search: { w: 'shell.searchField', flexShrink: '0' },
        chips: { flex: '1' },
      },
      tablet: {
        root: { flexWrap: 'wrap', columnGap: '8' },
        search: { flex: '1' },
        chips: { order: '1', flexBasis: '100%' },
      },
      phone: {
        root: { flexWrap: 'wrap', columnGap: '8' },
        search: { flex: '1' },
        chips: { order: '1', flexBasis: '100%' },
      },
    },
  },
  defaultVariants: { layout: 'desktop' },
})
