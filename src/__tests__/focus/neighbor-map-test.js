import NeighborMap from '../../context/neighbor-map'
import { Tree } from '../../context/tree'

const element = (xx, yy, canFocus = true) => ({ xx, yy, canFocus })
const container = (xx, yy) => element(xx, yy, false)

// a0 a1
// b0
const twoRows = () => {
    const tree = new Tree()
    tree.insert('page', container(0, 0))
    tree.insert('page_rowa', container(0, 0))
    tree.insert('page_rowa_a0', element(0, 0))
    tree.insert('page_rowa_a1', element(1, 0))
    tree.insert('page_rowb', container(0, 1))
    tree.insert('page_rowb_b0', element(0, 1))
    return tree
}

describe('Neighbor map', () => {
    test('finds siblings, crosses containers, and loops rows', () => {
        const map = NeighborMap.build(twoRows())
        expect(map.getNeighbor('page_rowa_a0', 'right')).toBe('page_rowa_a1')
        expect(map.getNeighbor('page_rowa_a1', 'right')).toBe('page_rowa_a0')
        expect(map.getNeighbor('page_rowa_a1', 'down')).toBe('page_rowb_b0')
        expect(map.getNeighbor('page_rowb_b0', 'up')).toBe('page_rowa_a0')
        expect(map.getNeighbor('page_rowb_b0', 'down')).toBe(null)
        expect(map.getNeighbor('missing', 'down')).toBe(null)
    })

    test('answers do not change until the next build', () => {
        const tree = twoRows()
        const map = NeighborMap.build(tree)
        tree.prune('page_rowb')
        expect(map.getNeighbor('page_rowa_a0', 'down')).toBe('page_rowb_b0')
        expect(NeighborMap.build(tree).getNeighbor('page_rowa_a0', 'down')).toBe(null)
    })

    test('a parent that was never registered does not throw', () => {
        const tree = new Tree()
        tree.insert('unregistered_first', element(0, 0))
        tree.insert('unregistered_second', element(0, 1))
        const map = NeighborMap.build(tree)
        expect(map.getNeighbor('unregistered_first', 'down')).toBe('unregistered_second')
        expect(map.getNeighbor('unregistered_first', 'up')).toBe(null)
    })
})
