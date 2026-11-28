import type { ReactNode } from 'react'
import { createSlotRecipeContext } from '../../styled-system/jsx'
import { dataTableToolbar, type DataTableToolbarVariantProps } from '../../styled-system/recipes'
import { type FilterChip, FilterChips } from '../controls/filter-chips'
import type { Scalar } from '../controls/scalar'
import { SearchField } from '../controls/search-field'
import { CloseCircleIcon, SearchIcon } from '../foundations/icons'

const { withProvider, withContext } = createSlotRecipeContext(dataTableToolbar)
const Root = withProvider('div', 'root')
const Search = withContext('div', 'search')
const Chips = withContext('div', 'chips')
const End = withContext('div', 'end')

/** The toolbar's search: the caller holds the text and filters the rows. */
export type DataTableToolbarSearch = {
  /** The field's accessible name, such as "Search ideas"; also the placeholder when `placeholder` is not set. */
  label: string
  placeholder?: string | undefined
  value: string
  onValueChange?: ((value: string) => void) | undefined
  /** The name of the clear button, such as "Clear the search". */
  clearLabel?: string | undefined
}

/** The toolbar's filter chips: the caller counts the rows of each chip and filters by the picked ones. */
export type DataTableToolbarChips = {
  /** The chip group's accessible name, such as "Filter by area". */
  label: string
  items: readonly FilterChip[]
  value: readonly string[]
  onValueChange?: ((value: string[]) => void) | undefined
}

export type DataTableToolbarProps = Scalar<DataTableToolbarVariantProps> & {
  search: DataTableToolbarSearch
  /** No chips when not set or with no items. */
  chips?: DataTableToolbarChips | undefined
  /** The page's own controls at the end of the row: Sort and Filter menus, a view switch or a legend. */
  end?: ReactNode
  /** While the rows load: the search and the chips draw disabled. The caller disables its own `end` controls. */
  disabled?: boolean | undefined
}

/**
 * The row over a data table, or over a page's list: the search, the filter
 * chips with counts and the page's own controls at the end. It filters
 * nothing: it shows the props and reports each change. `layout` comes from
 * the page, never from a window measure: `desktop` keeps one row with a
 * 320 px search; `tablet` and `phone` give the search the row and put the
 * chips on a row of their own, which scrolls sideways.
 */
export function DataTableToolbar({ search, chips, end, disabled, layout = 'desktop' }: DataTableToolbarProps) {
  const desktop = layout === 'desktop'
  const hasEnd = end !== undefined && end !== null && end !== false
  return (
    <Root layout={layout}>
      <Search>
        <SearchField
          label={search.label}
          placeholder={search.placeholder ?? search.label}
          size={desktop ? 'md' : 'lg'}
          textSize={desktop ? 'sm' : 'md'}
          icon={<SearchIcon />}
          clearIcon={<CloseCircleIcon />}
          clearSize="16"
          clearLabel={search.clearLabel}
          value={search.value}
          onValueChange={search.onValueChange}
          disabled={disabled}
        />
      </Search>
      {chips === undefined || chips.items.length === 0 ? null : (
        <Chips>
          <FilterChips
            label={chips.label}
            items={chips.items}
            value={chips.value}
            onValueChange={chips.onValueChange}
            size={layout === 'phone' ? 'phone' : 'compact'}
            disabled={disabled}
          />
        </Chips>
      )}
      {hasEnd ? <End>{end}</End> : null}
    </Root>
  )
}
