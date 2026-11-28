import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { css } from '../../styled-system/css'
import { Button } from '../controls/button'
import { expectScrollAreas } from '../controls/scroll-area.testing'
import { atTextSize, textSizes, textSpills } from '../controls/text-size.testing'
import { DataTable, type DataTableColumn, type DataTableProps, DataTableTitle } from './data-table'
import { StatusPill } from './status-pill'

const frames = {
  desktop: css({ bg: 'bg.canvas', p: '24' }),
  tablet: css({ bg: 'bg.canvas', p: '16', w: 'shell.dialogWide' }),
  phone: css({ bg: 'bg.canvas', p: '16', w: 'shell.dialogWide' }),
}

// A link in the first cell, as a QA row's PR (D06): it must not be inside the row's link or button.
const openPr = fn()
function PrLink({ pr }: { pr: string }) {
  return (
    <a
      href={`#pr-${pr.slice(1)}`}
      onClick={(e) => {
        e.preventDefault()
        openPr(pr)
      }}
    >
      {pr}
    </a>
  )
}

// Design data of the Ideas frames (D08 262:206 and on).
type Idea = { id: string; title: string; purpose: string; pr?: string; tags: string; kind: string; state: 'open' | 'needsYou'; updated: string }
const ideas: Idea[] = [
  { id: 'projects', title: 'Projects page', purpose: 'The project page in the-bridge.', tags: 'area/the-bridge', kind: 'Idea', state: 'open', updated: 'Today' },
  { id: 'speech', title: 'Speech to text in the-bridge', purpose: 'Live dictation in the composer.', tags: 'area/the-bridge', kind: 'Idea', state: 'open', updated: '23 Nov' },
  { id: 'factory', title: 'Implementation factory', purpose: 'A workflow from a ready issue to a verified PR.', pr: '#535', tags: 'area/toolkit', kind: 'Proposal', state: 'needsYou', updated: '13 Nov' },
]
const columns: DataTableColumn<Idea>[] = [
  { id: 'title', header: 'Idea', width: 'fill', sortable: true, cell: (i) => <DataTableTitle title={i.title} detail={i.pr === undefined ? i.purpose : <PrLink pr={i.pr} />} /> },
  { id: 'tags', header: 'Tags', tablet: 'hide', cell: (i) => i.tags },
  { id: 'kind', header: 'Kind', sortable: true, tablet: 'hide', cell: (i) => i.kind },
  { id: 'state', header: 'State', sortable: true, cell: (i) => <StatusPill label={i.state === 'open' ? 'Open' : 'Needs you'} tone={i.state === 'open' ? 'idle' : 'needsYou'} dot /> },
  { id: 'updated', header: 'Updated', align: 'end', sortable: true, sortFirst: 'desc', cell: (i) => i.updated },
]

type Args = Omit<DataTableProps<Idea>, 'rows' | 'rowKey' | 'columns' | 'label'> & { onAction: (id: string) => void; rows?: Idea[] | undefined }

function Table({ onAction, layout = 'desktop', rows = ideas, ...props }: Args) {
  return (
    <div className={frames[layout]}>
      <DataTable
        {...props}
        label="Ideas"
        layout={layout}
        rows={rows}
        rowKey={(i) => i.id}
        columns={columns}
        actionLabel="Actions"
        rowAction={(i) => (
          <Button
            size={layout === 'desktop' ? 'sm' : 'lg'}
            onClick={() => {
              onAction(i.id)
            }}
          >
            Launch
          </Button>
        )}
      />
    </div>
  )
}

const meta = {
  title: 'Data display/Data table',
  component: Table,
  args: {
    sort: { column: 'updated', dir: 'desc' },
    onSortChange: fn(),
    onRowSelect: fn(),
    onAction: fn(),
    pager: { page: 1, pageSize: 10, total: 3, pageSizes: [10, 25, 50] },
  },
} satisfies Meta<typeof Table>

export default meta
type Story = StoryObj<typeof meta>

const box = (el: Element) => el.getBoundingClientRect()

const desktopPlay: Story['play'] = async ({ canvasElement, args }) => {
  const canvas = within(canvasElement)
  await expectScrollAreas(canvasElement, 'x', '.data-table__frame')
  // The frame is the first stop of the Tab key and shows the ring, so the arrow keys scroll a wide table (Safari).
  const frame = canvasElement.querySelector('.data-table__frame')
  await userEvent.tab()
  await expect(document.activeElement).toBe(frame)
  await expect(frame === null ? '' : getComputedStyle(frame).outlineStyle).toBe('solid')
  const table = canvas.getByRole('table', { name: 'Ideas' })
  const [head, first] = within(table).getAllByRole('row')
  if (head === undefined || first === undefined) throw new Error('no rows')
  // D08 262:179 and 262:206: a head of 32.5 and rows of 55, as Figma draws them (a collapsed 1 px line is half in each row).
  await expect(box(head).height).toBe(32.5)
  await expect(box(first).height).toBe(55)
  await expect(canvas.getByRole('columnheader', { name: /Updated/ })).toHaveAttribute('aria-sort', 'descending')
  await expect(canvas.getByRole('columnheader', { name: 'Tags' })).not.toHaveAttribute('aria-sort')
  // The sorted column turns its direction; another column starts at its first direction.
  await userEvent.click(canvas.getByRole('button', { name: /Updated/ }))
  await expect(args.onSortChange).toHaveBeenLastCalledWith({ column: 'updated', dir: 'asc' })
  await userEvent.click(canvas.getByRole('button', { name: /Kind/ }))
  await expect(args.onSortChange).toHaveBeenLastCalledWith({ column: 'kind', dir: 'asc' })
  // QA D06 256:222: the row action is 92 wide with a pointer.
  await expect(box(canvas.getAllByRole('button', { name: 'Launch' })[0] ?? table).width).toBe(92)
  await expect(canvas.getByText('1–3 of 3')).toBeVisible()
}

/** The Ideas table (D08): sortable heads with their marks, a title over its detail, a pill, an end-aligned date and the pager. */
export const DesktopDark: Story = { play: desktopPlay, globals: { mode: 'dark' } }
export const DesktopLight: Story = { play: desktopPlay, globals: { mode: 'light' } }

const openPlay: Story['play'] = async ({ canvasElement, args }) => {
  const canvas = within(canvasElement)
  const launch = canvas.getAllByRole('button', { name: 'Launch' })[0]
  const open = canvas.getByRole('button', { name: /Projects page/ })
  if (launch === undefined) throw new Error('no action')
  // A press on the action runs it and never opens the row: the action is not in the row's button and sits over its cover.
  await expect(open.contains(launch)).toBe(false)
  await userEvent.click(launch)
  await expect(args.onAction).toHaveBeenCalledWith('projects')
  await expect(args.onRowSelect).not.toHaveBeenCalled()
  // A layer later in the page with no z-index, as a portalled menu, draws over the action (the frame isolates it).
  const layer = document.body.appendChild(document.createElement('div'))
  Object.assign(layer.style, { position: 'fixed', inset: '0' })
  const over = document.elementFromPoint(box(launch).x + box(launch).width / 2, box(launch).y + box(launch).height / 2)
  layer.remove()
  await expect(over).toBe(layer)
  // A press anywhere else on the row opens it, also on a cell after the first: the row's button covers that cell.
  const tags = canvas.getAllByText('area/the-bridge')[0] ?? open
  const hit = document.elementFromPoint(box(tags).x + box(tags).width / 2, box(tags).y + box(tags).height / 2)
  await expect(hit).toBe(open)
  await userEvent.click(open)
  await expect(args.onRowSelect).toHaveBeenCalledWith(ideas[0])
  // The same two presses with the test runner's real pointer (Chromium), which hits what is drawn at the point.
  if (!('__vitest_browser__' in globalThis)) return
  const real = (await import('vitest/browser')).userEvent
  const row = open.closest('tr') ?? open
  await real.click(row, { position: { x: box(tags).x - box(row).x + box(tags).width / 2, y: box(row).height / 2 } })
  await expect(args.onRowSelect).toHaveBeenCalledTimes(2)
  await real.click(launch)
  await expect(args.onAction).toHaveBeenCalledTimes(2)
  await expect(args.onRowSelect).toHaveBeenCalledTimes(2)
  // A press on the action cell's padding, beside Launch, opens the row.
  const cell = launch.closest('td') ?? launch
  await real.click(cell, { position: { x: 4, y: box(cell).height / 2 }, force: true })
  await expect(args.onRowSelect).toHaveBeenCalledTimes(3)
  // A link in the first cell is not inside the row's button, and its press opens only the link.
  await expect(canvasElement.querySelector('tbody :is(a, button) :is(a, button)')).toBeNull()
  openPr.mockClear()
  // Through its row, as the clicks above: the runner finds a bare link by a short name ('#'), which can match another.
  const pr = canvas.getByRole('link', { name: '#535' })
  const prRow = pr.closest('tr') ?? pr
  await real.click(prRow, { position: { x: box(pr).x - box(prRow).x + box(pr).width / 2, y: box(pr).y - box(prRow).y + box(pr).height / 2 } })
  await expect(openPr).toHaveBeenCalledWith('#535')
  await expect(args.onRowSelect).toHaveBeenCalledTimes(3)
}

/** A row that opens, with an action at its end: a click on the row opens it, a click on Launch only launches. */
export const OpenRowDark: Story = { play: openPlay, globals: { mode: 'dark' } }
export const OpenRowLight: Story = { play: openPlay, globals: { mode: 'light' } }

const linkPlay: Story['play'] = async ({ canvasElement }) => {
  // With rowHref the row is a link; onRowSelect is not used.
  const canvas = within(canvasElement)
  const link = canvas.getByRole('link', { name: /Projects page/ })
  const launch = canvas.getAllByRole('button', { name: 'Launch' })[0]
  const tags = canvas.getAllByText('area/the-bridge')[0]
  if (launch === undefined || tags === undefined) throw new Error('no row')
  await expect(link).toHaveAttribute('href', '#idea-projects')
  await expect(link.contains(launch)).toBe(false)
  // What a tap hits: the action at its centre, the link's cover over the rest of the row.
  const at = (el: Element) => document.elementFromPoint(box(el).x + box(el).width / 2, box(el).y + box(el).height / 2)
  await expect(launch.contains(at(launch))).toBe(true)
  await expect(at(tags)).toBe(link)
}

/** A row that is a link: one link for each row, its cover over the row, and the action beside it. */
export const LinkRowDark: Story = { args: { rowHref: (i: Idea) => `#idea-${i.id}`, onRowSelect: fn() }, play: linkPlay, globals: { mode: 'dark' } }
export const LinkRowLight: Story = { args: { rowHref: (i: Idea) => `#idea-${i.id}`, onRowSelect: fn() }, play: linkPlay, globals: { mode: 'light' } }

const tabletPlay: Story['play'] = async ({ canvasElement }) => {
  const canvas = within(canvasElement)
  // The tablet leaves out the columns marked `tablet: 'hide'`, and its row action is 108 wide (T06b 257:171).
  await expect(canvas.queryByRole('columnheader', { name: 'Tags' })).toBeNull()
  await expect(canvas.queryByRole('columnheader', { name: /Kind/ })).toBeNull()
  await expect(box(canvas.getAllByRole('button', { name: 'Launch' })[0] ?? canvasElement).width).toBe(108)
}

export const TabletDark: Story = { args: { layout: 'tablet' }, play: tabletPlay, globals: { mode: 'dark' } }
export const TabletLight: Story = { args: { layout: 'tablet' }, play: tabletPlay, globals: { mode: 'light' } }

const loadingPlay: Story['play'] = async ({ canvasElement }) => {
  const table = within(canvasElement).getByRole('table', { name: 'Ideas' })
  await expect(table).toHaveAttribute('aria-busy', 'true')
  await expect(within(table).getAllByRole('row')).toHaveLength(6)
  await expect(canvasElement.querySelector('.pager__root')).toBeNull()
}

/** While the rows load: the heads, five rows of skeletons and no pager. */
export const LoadingDark: Story = { args: { status: 'loading' }, play: loadingPlay, globals: { mode: 'dark' } }
export const LoadingLight: Story = { args: { status: 'loading' }, play: loadingPlay, globals: { mode: 'light' } }

const statusPlay: Story['play'] = async ({ canvasElement }) => {
  const canvas = within(canvasElement)
  await expect(canvas.getByRole('status')).toHaveTextContent('No idea matches the search')
  await expect(within(canvas.getByRole('table', { name: 'Ideas' })).getAllByRole('row')).toHaveLength(1)
  await expect(canvas.queryByText('1–3 of 3')).toBeNull()
}

/** A search that matches nothing: the heads and one status line, which a screen reader hears; no pager. */
export const NoMatchDark: Story = { args: { status: 'noMatch', statusText: 'No idea matches the search' }, play: statusPlay, globals: { mode: 'dark' } }
export const NoMatchLight: Story = { args: { status: 'noMatch', statusText: 'No idea matches the search' }, play: statusPlay, globals: { mode: 'light' } }

const emptyPagePlay: Story['play'] = async ({ canvasElement }) => {
  // Page 2 shows no rows (its last ones were removed) while page 1 has 10: the pager stays, so the owner can go back.
  await expect(within(canvasElement).getByRole('button', { name: /previous/i })).toBeEnabled()
}

/** A page with no rows left while page 1 has some: the pager stays. */
export const EmptyPageDark: Story = { args: { rows: [], pager: { page: 2, pageSize: 10, total: 12 } }, play: emptyPagePlay, globals: { mode: 'dark' } }
export const EmptyPageLight: Story = { args: { rows: [], pager: { page: 2, pageSize: 10, total: 12 } }, play: emptyPagePlay, globals: { mode: 'light' } }

const textSizesPlay: Story['play'] = async ({ canvasElement }) => {
  // The heads and cells; the action head's name is for a screen reader only, and the Pager has its own TextSizes stories.
  const cells = [...canvasElement.querySelectorAll('thead th:not(:last-child), tbody td')]
  for (const size of textSizes) {
    await atTextSize(size, async () => {
      await expect({ size, spills: cells.flatMap(textSpills) }).toEqual({ size, spills: [] })
    })
  }
}

/** The table at Small, Default and Large (d-122): no head, cell or pager text is cut. */
export const DataTableTextSizesDark: Story = { play: textSizesPlay, globals: { mode: 'dark', textSize: 'small' } }
export const DataTableTextSizesLight: Story = { play: textSizesPlay, globals: { mode: 'light', textSize: 'small' } }
