import { render, runActions, focusedTitle } from './test-utils';

import SnowGrid from '../component/wired/snow-grid'
import SnowTextButton from '../component/wired/snow-text-button'
import SnowView from '../component/wired/snow-view'

// Each cell is titled by its row, then its column
const Grid = ({ rows, columns, ...props }) => (
  <SnowGrid focusKey="grid" itemsPerRow={columns} {...props}>
    {Array.from({ length: rows * columns }, (unused, index) => (
      <SnowTextButton key={index} title={`Cell ${Math.floor(index / columns)}.${index % columns}`} />
    ))}
  </SnowGrid>
)

// The grid is in the middle column, directly between the up and down buttons
const surrounded = (start) => (
  <SnowView>
    <SnowTextButton focusStart={start === 'up'} focusKey="up" title="Up" xx={1} />
    <SnowView>
      <SnowTextButton focusStart={start === 'left'} focusKey="left" title="Left" xx={0} yy={0} />
      <Grid rows={2} columns={2} xx={1} yy={0} />
      <SnowTextButton focusStart={start === 'right'} focusKey="right" title="Right" xx={2} yy={0} />
    </SnowView>
    <SnowTextButton focusStart={start === 'down'} focusKey="down" title="Down" xx={1} />
  </SnowView>
)

describe('SnowGrid', () => {
  describe('Internal Movement', () => {
    test.each([
      ['1.1', 3, 1, '', 'Cell 0.0'],
      ['1.2', 3, 1, 'D', 'Cell 1.0'],
      ['2.1', 2, 2, 'R', 'Cell 0.1'],
      ['2.2', 2, 2, 'D', 'Cell 1.0'],
      ['3.1', 3, 3, 'RD', 'Cell 1.1'],
      ['3.2', 3, 3, 'DDRR', 'Cell 2.2'],
    ])('%s) %ix%i grid, moving "%s" focuses %s', async (id, rows, columns, actions, expected) => {
      await render(<Grid rows={rows} columns={columns} focusStart />)
      await runActions(actions)
      expect(focusedTitle()).toBe(expected)
    })
  })

  describe('External Movement', () => {
    test.each([
      // Entering the grid lands on the closest edge, in the column nearest to the button's own xx of 1
      ['4.1', 'left', 'R', 'Cell 0.0'],
      ['4.2', 'right', 'L', 'Cell 0.1'],
      ['4.3', 'up', 'D', 'Cell 0.1'],
      ['4.4', 'down', 'U', 'Cell 1.1'],
      // Crossing the grid leaves through the other side
      ['5.1', 'left', 'RRR', 'Right'],
      ['5.2', 'up', 'DDD', 'Down'],
    ])('%s) from the %s button, moving "%s" focuses %s', async (id, start, actions, expected) => {
      await render(surrounded(start))
      await runActions(actions)
      expect(focusedTitle()).toBe(expected)
    })
  })
})
