import type { ReactNode } from 'react'
import { createSlotRecipeContext } from '../../styled-system/jsx'
import { dataTable, type DataTableVariantProps } from '../../styled-system/recipes'
import type { Scalar } from '../controls/scalar'
import { SortDescIcon, SortIcon } from '../foundations/icons'
import { Pager, type PagerProps } from './pager'
import { Skeleton } from './skeleton'

const { withProvider, withContext } = createSlotRecipeContext(dataTable)
const Root = withProvider('div', 'root')
const Frame = withContext('div', 'frame')
const TableEl = withContext('table', 'table')
const HeadCell = withContext('th', 'headCell')
const SortButton = withContext('button', 'sort')
const Row = withContext('tr', 'row')
const Cell = withContext('td', 'cell')
const Status = withContext('div', 'status')

export type DataTableSort = { column: string; dir: 'asc' | 'desc' }

export type DataTableColumn<Row> = {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  /** `end` for numbers and dates, as the Updated column. */
  align?: 'start' | 'end' | undefined
  /** `fill` takes the width the other columns leave; give it to one column, such as the title. */
  width?: 'fill' | 'auto' | undefined
  sortable?: boolean | undefined
  /** The direction of the first sort on this column; `asc` when not set. A date column takes `desc`. */
  sortFirst?: 'asc' | 'desc' | undefined
}

export type DataTableStatus = 'ready' | 'loading' | 'empty' | 'noMatch' | 'error'

export type DataTableProps<Row> = Scalar<DataTableVariantProps> & {
  /** The table's accessible name, such as "Ideas". */
  label: string
  /** The rows of the page shown: the caller filters, sorts and slices them. */
  rows: readonly Row[]
  rowKey: (row: Row) => string
  columns: readonly DataTableColumn<Row>[]
  sort?: DataTableSort | undefined
  /** A press on a sortable head: the same column turns its direction, another starts at its `sortFirst`. */
  onSortChange?: ((sort: DataTableSort) => void) | undefined
  /** The pager under the table, when the status is `ready` and `total` is more than 0. */
  pager?: Omit<PagerProps, 'size'> | undefined
  status?: DataTableStatus | undefined
  /** The line for `empty`, `noMatch` or `error`, such as "No idea matches the search". */
  statusText?: string | undefined
  /** The rows of skeletons while `loading`; 5 when not set. */
  loadingRows?: number | undefined
}

/**
 * A table of records, such as a project's ideas or its QA items: the heads
 * with their sort marks, the rows, a status line and the pager. It filters, sorts
 * and pages nothing: the caller passes the rows of the page shown and
 * reports. Put it in a `Panel variant="section"`, under a
 * `DataTableToolbar`. `layout` comes from the page, never a window measure.
 */
export function DataTable<Row>({ label, rows, rowKey, columns, sort, onSortChange, pager, status = 'ready', statusText, loadingRows = 5, layout = 'desktop' }: DataTableProps<Row>) {
  const ready = status === 'ready'
  const press = (column: DataTableColumn<Row>) => {
    const dir = sort?.column === column.id ? (sort.dir === 'asc' ? 'desc' : 'asc') : (column.sortFirst ?? 'asc')
    onSortChange?.({ column: column.id, dir })
  }
  return (
    <Root layout={layout}>
      <Frame tabIndex={0}>
        <TableEl aria-label={label} aria-busy={status === 'loading' ? true : undefined}>
          <thead>
            <tr>
              {columns.map((c) => {
                const active = sort?.column === c.id ? sort.dir : undefined
                return (
                  <HeadCell
                    key={c.id}
                    scope="col"
                    data-align={c.align}
                    data-width={c.width}
                    aria-sort={active === undefined ? undefined : active === 'asc' ? 'ascending' : 'descending'}
                  >
                    {c.sortable === true ? (
                      <SortButton type="button" data-dir={active} onClick={() => {
                          press(c)
                        }}>
                        {c.header}
                        {active === undefined ? <SortIcon /> : <SortDescIcon />}
                      </SortButton>
                    ) : (
                      c.header
                    )}
                  </HeadCell>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {status === 'loading'
              ? Array.from({ length: loadingRows }, (_, i) => (
                  <Row key={i}>
                    {columns.map((c) => (
                      <Cell key={c.id}>
                        <Skeleton />
                      </Cell>
                    ))}
                  </Row>
                ))
              : ready
                ? rows.map((row) => (
                    <Row key={rowKey(row)}>
                      {columns.map((c) => (
                        <Cell key={c.id} data-align={c.align}>
                          {c.cell(row)}
                        </Cell>
                      ))}
                    </Row>
                  ))
                : null}
          </tbody>
        </TableEl>
        {/* Always in the page, so a screen reader hears the line when a search empties the table. */}
        <Status role="status">{ready || status === 'loading' ? '' : statusText}</Status>
      </Frame>
      {/* Kept while other pages have rows, so a page emptied by a removal can still go back. */}
      {ready && pager !== undefined && pager.total > 0 ? <Pager {...pager} size={layout} /> : null}
    </Root>
  )
}
