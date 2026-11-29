import { type ReactNode, useId, useRef } from 'react'
import { createSlotRecipeContext } from '../../styled-system/jsx'
import { dataTable, type DataTableVariantProps } from '../../styled-system/recipes'
import type { Scalar } from '../controls/scalar'
import { TruncatedText } from '../controls/tooltip'
import { ChevronRightIcon, SortDescIcon, SortIcon } from '../foundations/icons'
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
const OpenContent = withContext('span', 'content')
const OpenLink = withContext('a', 'open')
const OpenButton = withContext('button', 'open')
const ActionCell = withContext('td', 'action')
const ActionBox = withContext('div', 'action')
const List = withContext('ul', 'list')
const CardItem = withContext('li', 'card')
const CardTitle = withContext('span', 'cardTitle')
const CardDetail = withContext('span', 'cardDetail')
const CardLine = withContext('span', 'cardLine')
const Chevron = withContext('span', 'chevron')
const Status = withContext('div', 'status')
const TitleText = withContext('span', 'title')
const DetailText = withContext('span', 'detail')
const Hidden = withContext('span', 'hidden')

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
  /** `hide` leaves the column out on a tablet or phone, where the frames show fewer columns. */
  tablet?: 'hide' | undefined
  /** The column's part of the table width in percent, as the frames draw it (QA D06 256:159, T06 258:106). Columns with no share take what is left. */
  share?: DataTableShare | undefined
}

/** A part of the table width in percent, for the desktop and the tablet table; a phone draws cards. */
export type DataTableShare = { desktop?: number | undefined; tablet?: number | undefined }

// A share becomes the head cell's width through a CSS variable, which the recipe reads under `data-share`.
const shareOf = (share: DataTableShare | undefined, layout: 'desktop' | 'tablet' | 'phone') => (layout === 'desktop' ? share?.desktop : share?.tablet)
const shareRef = (value: number | undefined) => (cell: HTMLTableCellElement | null) => {
  if (cell === null) return
  if (value === undefined) cell.style.removeProperty('--data-table-share')
  else cell.style.setProperty('--data-table-share', `${String(value)}%`)
}

/** A row as a phone card (Ideas M08 265:131, QA M06 259:144): the title, then each line that is given. */
export type DataTableCard = {
  /** On up to 3 lines (Medium 14/20), and in full in a tooltip when cut. The other lines wrap in full. */
  title: string
  /** The line under the title (mono 12/16, fg.muted), such as the purpose or the repository and PR. */
  detail?: ReactNode
  /** A line of pills and facts, such as the state, the kind and the date. */
  meta?: ReactNode
  /** One more line, such as the comment count. */
  foot?: ReactNode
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
  /** The first cell becomes a link to this address, and a click anywhere on the row follows it. */
  rowHref?: ((row: Row) => string) | undefined
  /** Without `rowHref`: the first cell becomes a button, and a click anywhere on the row calls this. */
  onRowSelect?: ((row: Row) => void) | undefined
  /** A control at the end of each row, such as Launch or Open; its press never opens the row. */
  rowAction?: ((row: Row) => ReactNode) | undefined
  /** The name of the action column's head, read by a screen reader only. */
  actionLabel?: string | undefined
  /** The action column's part of the table width, as a column's `share`. */
  actionShare?: DataTableShare | undefined
  /** On a phone each row is a card with these parts, and with its row action or a chevron at its end. Without it, the card shows the first column. */
  card?: ((row: Row) => DataTableCard) | undefined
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
 * with their sort marks, a row that opens (a link or a button), an action
 * at the end of each row, a status line and the pager. It filters, sorts
 * and pages nothing: the caller passes the rows of the page shown and
 * reports. Put it in a `Panel variant="section"`, under a
 * `DataTableToolbar`. `layout` comes from the page, never a window measure.
 */
export function DataTable<Row>({ label, rows, rowKey, columns, sort, onSortChange, rowHref, onRowSelect, rowAction, actionLabel, actionShare, card, pager, status = 'ready', statusText, loadingRows = 5, layout = 'desktop' }: DataTableProps<Row>) {
  const shown = layout === 'desktop' ? columns : columns.filter((c) => c.tablet !== 'hide')
  const ready = status === 'ready'
  const id = useId()
  // The opener sits beside the first cell's content, never around it, so a link in that content is never inside
  // another link or button. The content names it; its cover takes a press anywhere on the row.
  const opens = rowHref !== undefined || onRowSelect !== undefined
  const opener = (row: Row, name: string) =>
    rowHref === undefined ? (
      <OpenButton
        type="button"
        aria-labelledby={name}
        onClick={() => {
          onRowSelect?.(row)
        }}
      />
    ) : (
      <OpenLink href={rowHref(row)} aria-labelledby={name} />
    )
  const end = (row: Row) =>
    rowAction !== undefined ? (
      <ActionBox>{rowAction(row)}</ActionBox>
    ) : opens ? (
      <Chevron aria-hidden>
        <ChevronRightIcon />
      </Chevron>
    ) : null
  const press = (column: DataTableColumn<Row>) => {
    const dir = sort?.column === column.id ? (sort.dir === 'asc' ? 'desc' : 'asc') : (column.sortFirst ?? 'asc')
    onSortChange?.({ column: column.id, dir })
  }
  return (
    <Root layout={layout}>
      <Frame tabIndex={layout === 'phone' ? undefined : 0}>
        {layout === 'phone' ? (
          // The role is explicit: Safari drops a list's role when its markers are removed (`list-style: none`).
          <List role="list" aria-label={label} aria-busy={status === 'loading' ? true : undefined}>
            {status === 'loading'
              ? Array.from({ length: loadingRows }, (_, i) => (
                  <CardItem key={i}>
                    <OpenContent>
                      <CardTitle>
                        <Skeleton />
                      </CardTitle>
                      <CardDetail>
                        <Skeleton />
                      </CardDetail>
                    </OpenContent>
                  </CardItem>
                ))
              : ready
                ? rows.map((row, r) => (
                    <PhoneCard key={rowKey(row)} name={`${id}-${String(r)}`} card={card?.(row)} first={shown[0]?.cell(row)} opener={opens ? opener(row, `${id}-${String(r)}`) : null} end={end(row)} />
                  ))
                : null}
          </List>
        ) : (
        <TableEl aria-label={label} aria-busy={status === 'loading' ? true : undefined}>
          <thead>
            <tr>
              {shown.map((c) => {
                const active = sort?.column === c.id ? sort.dir : undefined
                const share = shareOf(c.share, layout)
                return (
                  <HeadCell
                    key={c.id}
                    ref={shareRef(share)}
                    scope="col"
                    data-align={c.align}
                    data-width={c.width}
                    data-share={share === undefined ? undefined : ''}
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
              {rowAction === undefined ? null : (
                <HeadCell scope="col" ref={shareRef(shareOf(actionShare, layout))} data-share={shareOf(actionShare, layout) === undefined ? undefined : ''}>
                  <Hidden>{actionLabel}</Hidden>
                </HeadCell>
              )}
            </tr>
          </thead>
          <tbody>
            {status === 'loading'
              ? Array.from({ length: loadingRows }, (_, i) => (
                  <Row key={i}>
                    {shown.map((c) => (
                      <Cell key={c.id}>
                        <Skeleton />
                      </Cell>
                    ))}
                    {rowAction === undefined ? null : <Cell />}
                  </Row>
                ))
              : ready
                ? rows.map((row, r) => (
                    <Row key={rowKey(row)}>
                      {shown.map((c, i) => (
                        <Cell key={c.id} data-align={c.align}>
                          {i === 0 && opens ? (
                            <>
                              <OpenContent id={`${id}-${String(r)}`}>{c.cell(row)}</OpenContent>
                              {opener(row, `${id}-${String(r)}`)}
                            </>
                          ) : (
                            c.cell(row)
                          )}
                        </Cell>
                      ))}
                      {rowAction === undefined ? null : <ActionCell>{rowAction(row)}</ActionCell>}
                    </Row>
                  ))
                : null}
          </tbody>
        </TableEl>
        )}
        {/* Always in the page, so a screen reader hears the line when a search empties the table. */}
        <Status role="status">{ready || status === 'loading' ? '' : statusText}</Status>
      </Frame>
      {/* Kept while other pages have rows, so a page emptied by a removal can still go back. */}
      {ready && pager !== undefined && pager.total > 0 ? <Pager {...pager} size={layout} /> : null}
    </Root>
  )
}

type PhoneCardProps = { name: string; card: DataTableCard | undefined; first: ReactNode; opener: ReactNode; end: ReactNode }

// A card that opens owns its cut text: the pointer on it or the focus on its opener shows the whole text. A card that
// does not open has no control, so its cut text keeps a tab stop of its own.
function PhoneCard({ name, card, first, opener, end }: PhoneCardProps) {
  const ref = useRef<HTMLLIElement>(null)
  const owner = opener === null ? undefined : ref
  return (
    <CardItem ref={ref}>
      {card === undefined ? (
        <OpenContent id={name}>{first}</OpenContent>
      ) : (
        <OpenContent>
          <CardTitle id={name}>
            <TruncatedText lines={3} grow owner={owner}>
              {card.title}
            </TruncatedText>
          </CardTitle>
          {/* The detail wraps in full, as in M08 265:138, so the title's is the card's one tooltip. */}
          {card.detail === undefined ? null : <CardDetail>{card.detail}</CardDetail>}
          {card.meta === undefined ? null : <CardLine>{card.meta}</CardLine>}
          {card.foot === undefined ? null : <CardLine>{card.foot}</CardLine>}
        </OpenContent>
      )}
      {opener}
      {end}
    </CardItem>
  )
}

export type DataTableTitleProps = {
  title: string
  /** The line under the title, such as the record's purpose or a PR number. */
  detail?: ReactNode
}

/** A row's title (Regular 13/20, fg.default) over its detail line (12/16, fg.muted), as the Ideas and QA tables draw it. */
export function DataTableTitle({ title, detail }: DataTableTitleProps) {
  return (
    <>
      <TitleText>{title}</TitleText>
      {detail === undefined || detail === null ? null : <DetailText>{detail}</DetailText>}
    </>
  )
}
