import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, fn, userEvent, within } from 'storybook/test'
import { css } from '../../styled-system/css'
import { Button } from '../controls/button'
import type { FilterChip } from '../controls/filter-chips'
import { atTextSize, shortFields, textSizes, textSpills } from '../controls/text-size.testing'
import { FilterIcon } from '../foundations/icons'
import { DataTableToolbar, type DataTableToolbarProps } from './data-table-toolbar'

// The frames' widths: the desktop's content column, an iPad mini's and a phone's.
const frames = {
  desktop: css({ bg: 'bg.canvas', p: '24' }),
  tablet: css({ bg: 'bg.canvas', p: '16', w: 'shell.dialogWide' }),
  phone: css({ bg: 'bg.canvas', p: '16', w: 'shell.popoverPicker' }),
}

// Design data of the Ideas frames (D08 262:151).
const areas: FilterChip[] = [
  { value: 'area/the-bridge', label: 'area/the-bridge', count: 8 },
  { value: 'area/toolkit', label: 'area/toolkit', count: 4 },
  { value: 'area/orchestration', label: 'area/orchestration', count: 2 },
  { value: 'area/brain', label: 'area/brain', count: 2 },
  { value: 'area/library', label: 'area/library', count: 2 },
]

type Args = {
  layout: NonNullable<DataTableToolbarProps['layout']>
  chips: boolean
  end: boolean
  disabled: boolean
  onQueryChange: (value: string) => void
  onChipsChange: (value: string[]) => void
}

/** A page that holds the query and the picked chips, as a caller does. */
function Toolbar({ layout, chips, end, disabled, onQueryChange, onChipsChange }: Args) {
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  return (
    <div className={frames[layout]} data-testid="frame">
      <DataTableToolbar
        layout={layout}
        disabled={disabled}
        search={{
          label: 'Search ideas',
          clearLabel: 'Clear the search',
          value: query,
          onValueChange: (next) => {
            setQuery(next)
            onQueryChange(next)
          },
        }}
        chips={
          chips
            ? {
                label: 'Filter by area',
                items: areas,
                value: picked,
                onValueChange: (next) => {
                  setPicked(next)
                  onChipsChange(next)
                },
              }
            : undefined
        }
        end={
          end ? (
            <Button size={layout === 'desktop' ? 'md' : 'lg'} disabled={disabled}>
              <FilterIcon />
              Filter
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}

const meta = {
  title: 'Data display/Data table toolbar',
  component: Toolbar,
  args: { layout: 'desktop', chips: true, end: false, disabled: false, onQueryChange: fn(), onChipsChange: fn() },
} satisfies Meta<typeof Toolbar>

export default meta
type Story = StoryObj<typeof meta>

const box = (el: Element) => el.getBoundingClientRect()
const parts = (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement)
  return {
    canvas,
    search: canvas.getByRole('searchbox', { name: 'Search ideas' }),
    chips: canvas.queryByRole('group', { name: 'Filter by area' }),
    frame: canvas.getByTestId('frame'),
  }
}

const desktopPlay: Story['play'] = async ({ canvasElement, args }) => {
  const { canvas, search, chips } = parts(canvasElement)
  const field = search.closest('[data-part=root]') ?? search
  // D08 262:143: the search is 320 wide and 32 high, and the chips start 12 after it on the same row.
  await expect(box(field).width).toBe(320)
  await expect(box(field).height).toBe(32)
  if (chips === null) throw new Error('no chips')
  await expect(box(chips).left - box(field).right).toBe(12)
  await expect(Math.abs(box(chips).top + box(chips).height / 2 - (box(field).top + box(field).height / 2))).toBeLessThan(1)
  await userEvent.type(search, 'lab')
  await expect(args.onQueryChange).toHaveBeenLastCalledWith('lab')
  await userEvent.click(canvas.getByRole('button', { name: /area\/toolkit/ }))
  await expect(args.onChipsChange).toHaveBeenLastCalledWith(['area/toolkit'])
  await expect(canvas.getByRole('button', { name: /area\/toolkit/ })).toHaveAttribute('aria-pressed', 'true')
}

/** The desktop row (Ideas D08): the 320 px search, then the area chips with counts. A search and a chip report to the page. */
export const DesktopDark: Story = { play: desktopPlay, globals: { mode: 'dark' } }
export const DesktopLight: Story = { play: desktopPlay, globals: { mode: 'light' } }

const touchPlay: Story['play'] = async ({ canvasElement }) => {
  const { canvas, search, chips, frame } = parts(canvasElement)
  const field = search.closest('[data-part=root]') ?? search
  const end = canvas.getByRole('button', { name: 'Filter' })
  // The search is 36 high and shares its row with the end controls; the chips go on the next row, 12 below.
  await expect(box(field).height).toBe(36)
  await expect(Math.abs(box(end).top + box(end).height / 2 - (box(field).top + box(field).height / 2))).toBeLessThan(1)
  if (chips === null) throw new Error('no chips')
  await expect(box(chips).top - box(field).bottom).toBe(12)
  // The chip row scrolls inside its slot: the frame never gets wider than the phone.
  await expect(frame.scrollWidth).toBe(frame.clientWidth)
}

/** The tablet row: the search takes the row beside Filter, and the chips go under it. */
export const TabletDark: Story = { args: { layout: 'tablet', end: true }, play: touchPlay, globals: { mode: 'dark' } }
export const TabletLight: Story = { args: { layout: 'tablet', end: true }, play: touchPlay, globals: { mode: 'light' } }

/** The phone row (Ideas M08): as the tablet's, and the chips that do not fit scroll sideways. */
export const PhoneDark: Story = { args: { layout: 'phone', end: true }, play: touchPlay, globals: { mode: 'dark' } }
export const PhoneLight: Story = { args: { layout: 'phone', end: true }, play: touchPlay, globals: { mode: 'light' } }

const searchOnlyPlay: Story['play'] = async ({ canvasElement }) => {
  const { chips, frame } = parts(canvasElement)
  // No chips and no end controls: the toolbar draws the search alone, with no empty slot.
  await expect(chips).toBeNull()
  await expect(frame.querySelectorAll('.data-table-toolbar__chips, .data-table-toolbar__end')).toHaveLength(0)
}

/** A list with no chips and no end controls, such as the Toolkit's phone list. */
export const SearchOnlyDark: Story = { args: { chips: false }, play: searchOnlyPlay, globals: { mode: 'dark' } }
export const SearchOnlyLight: Story = { args: { chips: false }, play: searchOnlyPlay, globals: { mode: 'light' } }

const disabledPlay: Story['play'] = async ({ canvasElement }) => {
  const { canvas, search } = parts(canvasElement)
  // While the rows load (the loading standard), the search and every chip are off.
  await expect(search).toBeDisabled()
  for (const chip of within(canvas.getByRole('group', { name: 'Filter by area' })).getAllByRole('button')) await expect(chip).toBeDisabled()
}

/** While the rows load: the search and the chips draw off, so nothing the owner does is lost. */
export const DisabledDark: Story = { args: { disabled: true, end: true }, play: disabledPlay, globals: { mode: 'dark' } }
export const DisabledLight: Story = { args: { disabled: true, end: true }, play: disabledPlay, globals: { mode: 'light' } }

const textSizesPlay: Story['play'] = async ({ canvasElement }) => {
  const { search } = parts(canvasElement)
  const field = search.closest('[data-part=root]') ?? search
  // Small is as the frame: 32 high.
  await expect(box(field).height).toBe(32)
  for (const size of textSizes) {
    await atTextSize(size, async () => {
      await expect({ size, short: shortFields(canvasElement), spills: textSpills(canvasElement) }).toEqual({ size, short: [], spills: [] })
    })
  }
}

/** The toolbar at Small, Default and Large (d-122): no field line or chip label is cut. */
export const ToolbarTextSizesDark: Story = { args: { end: true }, play: textSizesPlay, globals: { mode: 'dark', textSize: 'small' } }
export const ToolbarTextSizesLight: Story = { args: { end: true }, play: textSizesPlay, globals: { mode: 'light', textSize: 'small' } }
