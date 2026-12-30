import React from 'react'
import _ from 'lodash'
import { native } from 'react-native'
import { act, create } from 'react-test-renderer'

import { FocusContextProvider } from '../../context/snow-focus-context'
import { HubContextProvider } from '../../context/snow-hub-context'
import { InputContextProvider } from '../../context/snow-input-context'
import { LayerContextProvider } from '../../context/snow-layer-context'
import { NavigationContextProvider } from '../../context/snow-navigation-context'
import { SnowContextProvider, useSnowContext } from '../../context/snow-context'
import { StyleContextProvider } from '../../context/snow-style-context'
import { SnowSafeArea } from '../../component/snow-safe-area'
import { SnowGrid } from '../../component/wired/snow-grid'
import { SnowImageGrid } from '../../component/wired/snow-image-grid'
import { SnowTabs } from '../../component/wired/snow-tabs'
import { SnowTextButton } from '../../component/wired/snow-text-button'
import { SnowView } from '../../component/wired/snow-view'

// Longer than the 100ms debounce used by both navigation and focus
const SETTLE = 160
// Mounting a page goes through a few of those debounces in a row
const MOUNT = 450

const texts = Array.from({ length: 60 }, (unused, index) => `text ${index}`)
const images = Array.from({ length: 25 }, (unused, index) => ({ id: index, name: `image ${index}` }))

let snow = null
let pageRenders = 0
let root = null

const MainPage = () => {
    pageRenders += 1
    snow = useSnowContext()
    return (
        <SnowView focusKey="main">
            <SnowTabs focusKey="tabs" focusStart headers={['Text', 'Image']}>
                <SnowGrid
                    focusKey="texts"
                    items={texts}
                    renderItem={(item) => <SnowTextButton title={item} onPress={() => { }} />}
                />
                <SnowImageGrid focusKey="images" items={images} getItemName={(item) => item.name} />
            </SnowTabs>
        </SnowView>
    )
}

const OtherPage = () => {
    snow = useSnowContext()
    return (
        <SnowView focusKey="other">
            <SnowTextButton focusKey="first" focusStart title="first" onPress={() => { }} />
            <SnowTextButton focusKey="second" title="second" onPress={() => { }} />
            <SnowTextButton focusKey="with_underscore" title="third" onPress={() => { }} />
        </SnowView>
    )
}

// Without a focusKey, this has the same path as any other unkeyed view at the root
const PlainPage = () => {
    snow = useSnowContext()
    return (
        <SnowView>
            <SnowTextButton focusKey="first" focusStart title="first" onPress={() => { }} />
            <SnowTextButton focusKey="second" title="second" onPress={() => { }} />
        </SnowView>
    )
}

const routePaths = { main: '/main', other: '/other', plain: '/plain' }
const routePages = { '/main': MainPage, '/other': OtherPage, '/plain': PlainPage }

const CurrentPage = () => {
    const { CurrentPage: Page } = useSnowContext()
    return <Page />
}

// Waiting in small steps lets effects run between timers, the same as they would in an app
const wait = async (milliseconds) => {
    const end = Date.now() + milliseconds
    while (Date.now() < end) {
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)) })
    }
}

const hostNodes = (filter) => root.root.findAll(node => typeof node.type === 'string' && filter(node))

// The last few segments are enough to tell elements apart, and are readable when a test fails
const focused = () => hostNodes(node => node.props.isFocused === true)
    .map(node => node.props.testID.split('_').slice(-2).join('_'))
    .join(' and ')

const press = async (key, settle = SETTLE) => {
    await act(async () => { native.remoteHandler({ eventType: key }) })
    const immediate = focused()
    if (settle) await wait(settle)
    return immediate
}

const layoutEverything = async () => {
    await act(async () => {
        hostNodes(node => node.props.onLayout).forEach(node => {
            node.props.onLayout({ nativeEvent: { layout: { height: 1000 } } })
        })
    })
    await wait(30)
}

const tab = (index) => `row-0-view-0x-0y_tabs-tab-${index}-text-button-${index}x-0y`
const textCell = (xx, yy) => `row-${yy}-view-0x-${yy}y_cell-text-button-${xx}x-0y`
const imageCell = (xx, yy) => `row-${yy}-view-0x-${yy}y_cell-image-button-${xx}x-0y`
const pager = 'view-0x-0y_next-page-button-text-button-0x-0y'

beforeEach(async () => {
    native.measured = []
    native.scrolls = []
    native.positions = {}
    await act(async () => {
        root = create(
            <StyleContextProvider>
                <HubContextProvider>
                    <InputContextProvider>
                        <NavigationContextProvider
                            routePaths={routePaths}
                            routePages={routePages}
                            initialRoutePath="/main">
                            <FocusContextProvider ENABLE_FOCUS>
                                <LayerContextProvider>
                                    <SnowContextProvider>
                                        <SnowSafeArea>
                                            <CurrentPage />
                                        </SnowSafeArea>
                                    </SnowContextProvider>
                                </LayerContextProvider>
                            </FocusContextProvider>
                        </NavigationContextProvider>
                    </InputContextProvider>
                </HubContextProvider>
            </StyleContextProvider>
        )
    })
    await wait(MOUNT)
})

afterEach(async () => {
    await act(async () => { root.unmount() })
})

describe('Focus movement', () => {
    test('focusStart is focused after mounting', () => {
        expect(focused()).toBe(tab(0))
    })

    test('moves through tabs, pager, and cells without waiting on the debounce', async () => {
        const steps = [
            ['down', pager],
            ['down', textCell(0, 0)],
            ['right', textCell(1, 0)],
            ['down', textCell(1, 1)],
            ['left', textCell(0, 1)],
            // Looping around the row
            ['left', textCell(4, 1)],
            ['right', textCell(0, 1)],
            ['up', textCell(0, 0)],
            ['up', pager],
            ['up', tab(0)]
        ]
        for (const [key, expected] of steps) {
            expect([key, await press(key)]).toEqual([key, expected])
            expect([key, focused()]).toEqual([key, expected])
        }
    })

    test('rapid presses are not dropped', async () => {
        await press('down')
        await press('down')
        for (const key of ['right', 'right', 'down', 'down', 'left']) {
            await press(key, 0)
        }
        expect(focused()).toBe(textCell(1, 2))
        await wait(SETTLE)
        expect(focused()).toBe(textCell(1, 2))
    })

    test('changing tabs keeps focus on the header and leads into the new tab', async () => {
        await press('right')
        await press('select', MOUNT)
        expect(focused()).toBe(tab(1))
        await press('down')
        expect(focused()).toBe(imageCell(1, 0))
    })
})

describe('Navigation', () => {
    test('a focusKey containing the path delimiter can be reached and left', async () => {
        await act(async () => { snow.navPush({ path: '/other', func: false }) })
        await wait(MOUNT)
        await press('down')
        await press('down')
        expect(focused()).toBe('other-view-0x-0y_with-underscore-text-button-0x-2y')
        await press('up')
        expect(focused()).toBe('other-view-0x-0y_second-text-button-0x-1y')
    })

    test('push and pop place focus on focusStart', async () => {
        await press('down')
        await act(async () => { snow.navPush({ path: '/other', func: false }) })
        await wait(MOUNT)
        expect(focused()).toBe('other-view-0x-0y_first-text-button-0x-0y')
        await press('down')
        expect(focused()).toBe('other-view-0x-0y_second-text-button-0x-1y')

        await act(async () => { snow.navPop() })
        await wait(MOUNT)
        expect(snow.currentRoute.routePath).toBe('/main')
        expect(snow.navigationHistory.length).toBe(1)
        expect(focused()).toBe(tab(0))
    })

    test('modal keeps focus inside, then restores it when closed', async () => {
        await press('down')
        await press('down')
        await press('right')
        await act(async () => {
            snow.pushModal({
                props: { onRequestClose: () => snow.popModal() },
                render: (modalProps) => (
                    <SnowView focusKey="modal" parentPath={modalProps.parentPath}>
                        <SnowTextButton focusKey="one" focusStart title="one" onPress={() => { }} />
                        <SnowTextButton focusKey="two" title="two" onPress={() => snow.popModal()} />
                    </SnowView>
                )
            })
        })
        await wait(MOUNT)
        const inModal = (name, yy) => `modal-view-0x-0y_${name}-text-button-0x-${yy}y`
        expect(focused()).toBe(inModal('one', 0))
        await press('up')
        expect(focused()).toBe(inModal('one', 0))
        await press('down')
        expect(focused()).toBe(inModal('two', 1))
        await press('down')
        expect(focused()).toBe(inModal('two', 1))

        await press('select', MOUNT)
        expect(focused()).toBe(textCell(1, 0))
    })

    test('modal content without a parentPath or focusKey stays separate from the page', async () => {
        await act(async () => { snow.navPush({ path: '/plain', func: false }) })
        await wait(MOUNT)
        expect(focused()).toBe('view-0x-0y_first-text-button-0x-0y')
        await act(async () => {
            snow.pushModal({
                props: { onRequestClose: () => snow.popModal() },
                render: () => (
                    <SnowView>
                        <SnowTextButton focusKey="one" focusStart title="one" onPress={() => { }} />
                        <SnowTextButton focusKey="two" title="two" onPress={() => snow.popModal()} />
                    </SnowView>
                )
            })
        })
        await wait(MOUNT)
        expect(focused()).toBe('view-0x-0y_one-text-button-0x-0y')
        await press('down')
        expect(focused()).toBe('view-0x-0y_two-text-button-0x-1y')

        // Closing the modal must not remove the page from the focus tree
        await press('select', MOUNT)
        expect(focused()).toBe('view-0x-0y_first-text-button-0x-0y')
        await press('down')
        expect(focused()).toBe('view-0x-0y_second-text-button-0x-1y')
    })

    test('focus cannot move from the top modal into one underneath', async () => {
        const layer = (name) => ({
            props: { onRequestClose: () => snow.popModal() },
            render: () => <SnowTextButton focusKey={name} focusStart title={name} onPress={() => { }} />
        })
        await act(async () => { snow.pushModal(layer('bottom')) })
        await wait(MOUNT)
        expect(focused()).toContain('bottom-text-button')
        await act(async () => { snow.pushModal(layer('top')) })
        await wait(MOUNT)
        for (const key of ['up', 'down', 'left', 'right']) {
            await press(key)
            expect([key, focused()]).toEqual([key, expect.stringContaining('top-text-button')])
        }
    })

    test('back closes one modal at a time, and focus returns to the layer underneath', async () => {
        await act(async () => { snow.navPush({ path: '/plain', func: false }) })
        await wait(MOUNT)
        const close = jest.fn(() => snow.popModal())
        // Pushes another modal while mounting, before this one has claimed focus
        const Bottom = () => {
            React.useEffect(() => {
                snow.pushModal({
                    props: { onRequestClose: close },
                    render: () => <SnowTextButton focusKey="top" focusStart title="top" onPress={() => { }} />
                })
            }, [])
            return (
                <>
                    <SnowTextButton focusKey="other" title="other" onPress={() => { }} />
                    <SnowTextButton focusKey="bottom" focusStart yy={1} title="bottom" onPress={() => { }} />
                </>
            )
        }
        await act(async () => {
            snow.pushModal({ props: { onRequestClose: close }, render: () => <Bottom /> })
        })
        await wait(MOUNT)
        expect(focused()).toContain('top-text-button')

        await act(async () => { native.backHandler() })
        await wait(MOUNT)
        expect(close).toHaveBeenCalledTimes(1)
        expect(focused()).toContain('bottom-text-button')
        // The boundary of the bottom modal is active again
        await press('down')
        expect(focused()).toContain('bottom-text-button')
        await press('up')
        expect(focused()).toContain('other-text-button')

        await act(async () => { native.backHandler() })
        await wait(MOUNT)
        expect(close).toHaveBeenCalledTimes(2)
        expect(focused()).toBe('view-0x-0y_first-text-button-0x-0y')
    })

    test('clearing stacked modals returns focus to the page', async () => {
        const layer = (name) => ({
            props: { onRequestClose: () => snow.popModal() },
            render: () => <SnowTextButton focusKey={name} focusStart title={name} onPress={() => { }} />
        })
        for (const name of ['bottom', 'top']) {
            await act(async () => { snow.pushModal(layer(name)) })
            await wait(MOUNT)
        }
        // A page often pops its own modal in an effect cleanup, after everything was already cleared
        await act(async () => { snow.clearModals(); snow.popModal() })
        await wait(MOUNT)
        expect(focused()).toBe(tab(0))
    })

    test('route param updates made before a render build on each other', async () => {
        await act(async () => {
            snow.navUpdate({ one: 1, two: 2 })
            snow.navRemove('one')
            snow.navUpdate({ three: 3 })
        })
        await wait(SETTLE)
        expect(snow.currentRoute.routeParams).toMatchObject({ two: 2, three: 3 })
        expect(snow.currentRoute.routeParams).not.toHaveProperty('one')
    })
})

describe('Scrolling', () => {
    test('moving to a distant cell scrolls to it', async () => {
        hostNodes(node => node.props.testID?.endsWith(textCell(0, 3))).forEach(node => {
            native.positions[node.props.testID] = 3000
        })
        await layoutEverything()
        native.scrolls = []
        for (const key of ['down', 'down', 'down', 'down', 'down']) await press(key)
        expect(focused()).toBe(textCell(0, 3))
        // Centered in the 1000 tall viewport
        expect(native.scrolls.at(-1)).toBe(2550)
    })

    test('focusOn a container scrolls to it', async () => {
        const row = hostNodes(node => node.props.testID?.endsWith('_row-4-view-0x-4y'))[0].props.testID
        native.positions[row] = 4000
        await layoutEverything()
        native.scrolls = []
        await act(async () => { snow.focusOn(row) })
        await wait(SETTLE)
        expect(native.scrolls).toEqual([3550])
    })
})

describe('Performance', () => {
    test('a focus move renders the page once', async () => {
        await press('down')
        pageRenders = 0
        await press('down')
        expect(pageRenders).toBe(1)
    })

    test('a focus move does not merge styles again', async () => {
        await press('right')
        await press('select', MOUNT)
        await press('down')
        const merge = jest.spyOn(_, 'merge')
        await press('right')
        const count = merge.mock.calls.length
        merge.mockRestore()
        expect(count).toBe(0)
    })

    test('only focusable elements are measured on layout', async () => {
        await layoutEverything()
        expect(native.measured.length).toBeGreaterThan(0)
        const focusable = new Set(hostNodes(node => node.props.focusable === true).map(node => node.props.testID))
        expect(native.measured.filter(testID => !focusable.has(testID))).toEqual([])
    })
})
