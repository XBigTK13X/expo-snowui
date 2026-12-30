const DIRECTIONS = ['up', 'down', 'left', 'right']

// Copy only what the neighbor search needs.
// Elements registering or unregistering after this do not change the answers until the next build.
const copyNode = (node, parent, nodes) => {
    const copy = {
        path: node.path,
        parent,
        children: new Map(),
        value: node.value ? {
            xx: node.value.xx,
            yy: node.value.yy,
            canFocus: node.value.canFocus
        } : null
    }
    nodes.set(copy.path, copy)
    for (const [segmentName, child] of node.children) {
        copy.children.set(segmentName, copyNode(child, copy, nodes))
    }
    return copy
}

// A key press only needs one direction from one element.
// Searching when asked, instead of for every element up front, keeps rebuilds cheap on large pages.
export const build = (tree) => {
    const nodes = new Map()
    copyNode(tree.root, null, nodes)
    const found = new Map()

    const getNeighbor = (focusPath, direction) => {
        const node = nodes.get(focusPath)
        if (!node) return null

        let neighbors = found.get(focusPath)
        if (!neighbors) {
            neighbors = {}
            found.set(focusPath, neighbors)
        }
        if (neighbors[direction] === undefined) {
            neighbors[direction] = findSpatialNeighbor(node, direction)
        }
        return neighbors[direction]
    }

    // This searches everything, so it is only meant for debugging
    const toObject = () => {
        const result = {}
        for (const focusPath of nodes.keys()) {
            result[focusPath] = {}
            for (const direction of DIRECTIONS) {
                result[focusPath][direction] = getNeighbor(focusPath, direction)
            }
        }
        return result
    }

    return { getNeighbor, toObject, size: nodes.size }
}

function findSpatialNeighbor(originNode, direction) {
    if (!originNode.value) return null

    let currentSearchNode = originNode

    while (currentSearchNode.parent) {
        // Without a value there are no coordinates to compare against siblings.
        // This happens when a parentPath was never registered.
        if (!currentSearchNode.value) {
            currentSearchNode = currentSearchNode.parent
            continue
        }

        const siblings = Array.from(currentSearchNode.parent.children.values())
            .filter(node => node !== currentSearchNode)

        const candidates = getSortedCandidates(currentSearchNode, siblings, direction)

        for (const sibling of candidates) {
            if (sibling.value?.canFocus) {
                return sibling.path
            }
            const entryLeaf = findEntryNodeInBranch(sibling, direction, originNode.value.xx, originNode.value.yy)
            if (entryLeaf) {
                return entryLeaf.path
            }
        }

        currentSearchNode = currentSearchNode.parent
    }

    if (direction === 'left' || direction === 'right') {
        return findRowLoopNeighbor(originNode, direction)
    }

    return null
}

function findRowLoopNeighbor(originNode, direction) {
    if (!originNode.parent) return null

    const originY = originNode.value.yy

    const rowSiblings = Array.from(originNode.parent.children.values())
        .filter(node => node.value && node.value.yy === originY)

    if (rowSiblings.length <= 1) return null

    const sortedRow = rowSiblings.slice().sort((aa, bb) => aa.value.xx - bb.value.xx)
    const targetNode = direction === 'right' ? sortedRow[0] : sortedRow[sortedRow.length - 1]

    if (targetNode === originNode) return null

    if (targetNode.value?.canFocus) {
        return targetNode.path
    }

    const entryLeaf = findEntryNodeInBranch(targetNode, direction, originNode.value.xx, originNode.value.yy)
    return entryLeaf ? entryLeaf.path : null
}

function getSortedCandidates(origin, siblings, direction) {
    const ox = origin.value.xx
    const oy = origin.value.yy

    return siblings
        .filter(node => {
            if (!node.value) return false
            const cx = node.value.xx
            const cy = node.value.yy

            switch (direction) {
                case 'up': return cy < oy
                case 'down': return cy > oy
                case 'left': return cx < ox
                case 'right': return cx > ox
                default: return false
            }
        })
        .sort((aa, bb) => {
            const ax = aa.value.xx
            const ay = aa.value.yy
            const bx = bb.value.xx
            const by = bb.value.yy

            if (direction === 'up' || direction === 'down') {
                const rowDistA = Math.abs(ay - oy)
                const rowDistB = Math.abs(by - oy)
                if (rowDistA !== rowDistB) {
                    return rowDistA - rowDistB
                }
                return Math.abs(ax - ox) - Math.abs(bx - ox)
            } else {
                const colDistA = Math.abs(ax - ox)
                const colDistB = Math.abs(bx - ox)
                if (colDistA !== colDistB) {
                    return colDistA - colDistB
                }
                return Math.abs(ay - oy) - Math.abs(by - oy)
            }
        })
}

function findEntryNodeInBranch(parentNode, direction, targetX, targetY) {
    if (!parentNode.children || parentNode.children.size === 0) return null

    const candidates = Array.from(parentNode.children.values())
    let edgeNodes = []
    let minMax = (direction === 'down' || direction === 'right') ? Infinity : -Infinity

    for (const node of candidates) {
        if (!node.value) continue

        const val = (direction === 'up' || direction === 'down')
            ? node.value.yy
            : node.value.xx

        if ((direction === 'down' || direction === 'right') && val < minMax) {
            minMax = val
            edgeNodes = [node]
        } else if ((direction === 'up' || direction === 'left') && val > minMax) {
            minMax = val
            edgeNodes = [node]
        } else if (val === minMax) {
            edgeNodes.push(node)
        }
    }

    edgeNodes.sort((aa, bb) => {
        if (direction === 'up' || direction === 'down') {
            const preferredX = targetX ?? 0
            return Math.abs(aa.value.xx - preferredX) - Math.abs(bb.value.xx - preferredX)
        } else {
            const preferredY = targetY ?? 0
            return Math.abs(aa.value.yy - preferredY) - Math.abs(bb.value.yy - preferredY)
        }
    })

    for (const node of edgeNodes) {
        if (node.value?.canFocus) return node
        const deeper = findEntryNodeInBranch(node, direction, targetX, targetY)
        if (deeper) return deeper
    }

    return null
}

export default { build }