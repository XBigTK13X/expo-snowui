import { render, runActions, focusedTitle, screen } from './test-utils';

import SnowTabs from '../component/wired/snow-tabs'
import SnowGrid from '../component/wired/snow-grid'
import SnowTextButton from '../component/wired/snow-text-button'

const TwoGrids = () => (
  <SnowTabs focusStart focusKey="tabs" headers={['First Grid', 'Second Grid']}>
    <SnowGrid focusKey="one" itemsPerRow={1} itemsPerPage={1}>
      <SnowTextButton title="One Cell 0" />
      <SnowTextButton title="One Cell 1" />
      <SnowTextButton title="One Cell 2" />
    </SnowGrid>
    <SnowGrid focusKey="two" itemsPerRow={1} itemsPerPage={1}>
      <SnowTextButton title="Two Cell 0" />
      <SnowTextButton title="Two Cell 1" />
      <SnowTextButton title="Two Cell 2" />
    </SnowGrid>
  </SnowTabs>
)

describe('SnowTabs', () => {
  beforeEach(() => render(<TwoGrids />))

  test('1.1) First tab is focused on first render', () => {
    expect(focusedTitle()).toBe('First Grid')
  })

  test('1.2) Second tab is focused after moving R', async () => {
    await runActions('R')
    expect(focusedTitle()).toBe('Second Grid')
  })

  test("2) Paging the second tab keeps the first tab on its first page", async () => {
    // The second pager button is below the second tab. It goes back a page, wrapping around to the last
    await runActions('RPDPP')
    expect(focusedTitle()).toBe('<')
    expect(screen.getByText('Two Cell 1')).toBeTruthy()

    await runActions('ULP')
    expect(focusedTitle()).toBe('First Grid')
    expect(screen.getByText('One Cell 0')).toBeTruthy()

    // The second tab remembers its page
    await runActions('RP')
    expect(screen.getByText('Two Cell 1')).toBeTruthy()
  })
})
