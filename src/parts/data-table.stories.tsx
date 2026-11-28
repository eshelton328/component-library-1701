import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent, within } from 'storybook/test'
import { css } from '../../styled-system/css'
import { expectScrollAreas } from '../controls/scroll-area.testing'
import { atTextSize, textSizes, textSpills } from '../controls/text-size.testing'
import { DataTable, type DataTableColumn, type DataTableProps } from './data-table'
import { StatusPill } from './status-pill'

const frames = {
  desktop: css({ bg: 'bg.canvas', p: '24' }),
  tablet: css({ bg: 'bg.canvas', p: '16', w: 'shell.dialogWide' }),
  phone: css({ bg: 'bg.canvas', p: '16', w: 'shell.dialogWide' }),
}

// Design data of the Ideas frames (D08 262:206 and on).
type Idea = { id: string; title: string; tags: string; kind: string; state: 'open' | 'needsYou'; updated: string }
const ideas: Idea[] = [
  { id: 'projects', title: 'Projects page', tags: 'area/the-bridge', kind: 'Idea', state: 'open', updated: 'Today' },
  { id: 'speech', title: 'Speech to text in the-bridge', tags: 'area/the-bridge', kind: 'Idea', state: 'open', updated: '23 Nov' },
  { id: 'factory', title: 'Implementation factory', tags: 'area/toolkit', kind: 'Proposal', state: 'needsYou', updated: '13 Nov' },
]
const columns: DataTableColumn<Idea>[] = [
  { id: 'title', header: 'Idea', width: 'fill', sortable: true, cell: (i) => i.title },
  { id: 'tags', header: 'Tags', cell: (i) => i.tags },
  { id: 'kind', header: 'Kind', sortable: true, cell: (i) => i.kind },
  { id: 'state', header: 'State', sortable: true, cell: (i) => <StatusPill label={i.state === 'open' ? 'Open' : 'Needs you'} tone={i.state === 'open' ? 'idle' : 'needsYou'} dot /> },
  { id: 'updated', header: 'Updated', align: 'end', sortable: true, sortFirst: 'desc', cell: (i) => i.updated },
]

type Args = Omit<DataTableProps<Idea>, 'rows' | 'rowKey' | 'columns' | 'label'> & { rows?: Idea[] | undefined }

function Table({ layout = 'desktop', rows = ideas, ...props }: Args) {
  return (
    <div className={frames[layout]}>
      <DataTable
        {...props}
        label="Ideas"
        layout={layout}
        rows={rows}
        rowKey={(i) => i.id}
        columns={columns}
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
  const [head] = within(table).getAllByRole('row')
  if (head === undefined) throw new Error('no rows')
  // D08 262:179: a head of 32.5, as Figma draws it (a collapsed 1 px line is half in each row).
  await expect(box(head).height).toBe(32.5)
  await expect(canvas.getByRole('columnheader', { name: /Updated/ })).toHaveAttribute('aria-sort', 'descending')
  await expect(canvas.getByRole('columnheader', { name: 'Tags' })).not.toHaveAttribute('aria-sort')
  // The sorted column turns its direction; another column starts at its first direction.
  await userEvent.click(canvas.getByRole('button', { name: /Updated/ }))
  await expect(args.onSortChange).toHaveBeenLastCalledWith({ column: 'updated', dir: 'asc' })
  await userEvent.click(canvas.getByRole('button', { name: /Kind/ }))
  await expect(args.onSortChange).toHaveBeenLastCalledWith({ column: 'kind', dir: 'asc' })
  await expect(canvas.getByText('1–3 of 3')).toBeVisible()
}

/** The Ideas table (D08): sortable heads with their marks, a pill, an end-aligned date and the pager. */
export const DesktopDark: Story = { play: desktopPlay, globals: { mode: 'dark' } }
export const DesktopLight: Story = { play: desktopPlay, globals: { mode: 'light' } }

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
  // The heads and cells; the Pager has its own TextSizes stories.
  const cells = [...canvasElement.querySelectorAll('thead th, tbody td')]
  for (const size of textSizes) {
    await atTextSize(size, async () => {
      await expect({ size, spills: cells.flatMap(textSpills) }).toEqual({ size, spills: [] })
    })
  }
}

/** The table at Small, Default and Large (d-122): no head, cell or pager text is cut. */
export const DataTableTextSizesDark: Story = { play: textSizesPlay, globals: { mode: 'dark', textSize: 'small' } }
export const DataTableTextSizesLight: Story = { play: textSizesPlay, globals: { mode: 'light', textSize: 'small' } }
