import React from 'react'
import { native } from 'react-native'
import { act, create } from 'react-test-renderer'

import { FocusContextProvider } from '../../context/snow-focus-context'
import { InputContextProvider } from '../../context/snow-input-context'
import { NavigationContextProvider } from '../../context/snow-navigation-context'
import { StyleContextProvider } from '../../context/snow-style-context'
import { SnowRangeSlider } from '../../component/wired/snow-range-slider'

// Touch is covered by SnowRangeSlider-test, this is only the TV remote

let root = null
let onValueChange = null

const sleep = (milliseconds) => act(async () => {
    await new Promise(resolve => setTimeout(resolve, milliseconds))
})

const mount = async (props) => {
    onValueChange = jest.fn()
    const Page = () => {
        const [percent, setPercent] = React.useState(0.5)
        onValueChange.mockImplementation(setPercent)
        return <SnowRangeSlider focusStart percent={percent} onValueChange={onValueChange} {...props} />
    }
    await act(async () => {
        root = create(
            <StyleContextProvider>
                <InputContextProvider>
                    <NavigationContextProvider
                        routePaths={{ main: '/main' }}
                        routePages={{ '/main': Page }}
                        initialRoutePath="/main">
                        <FocusContextProvider ENABLE_FOCUS>
                            <Page />
                        </FocusContextProvider>
                    </NavigationContextProvider>
                </InputContextProvider>
            </StyleContextProvider>
        )
    })
    await sleep(450)
}

const press = (eventType, eventKeyAction) => act(async () => { native.remoteHandler({ eventType, eventKeyAction }) })
const thumbWidth = () => {
    const thumb = root.root.find(node => node.type === 'Pressable' && node.props.focusPath)
    return Object.assign({}, ...thumb.props.style.filter(Boolean)).width
}
const lastValue = () => onValueChange.mock.calls.at(-1)[0]

afterEach(async () => { await act(async () => { root.unmount() }) })

describe('without smallStep', () => {
    beforeEach(() => mount())

    test('select does not change the step or thumb', async () => {
        await press('select')
        expect(thumbWidth()).toBe(60)
        await press('right')
        expect(lastValue()).toBeCloseTo(0.51, 5)
    })
})

describe('with smallStep', () => {
    beforeEach(() => mount({ smallStep: 0.001 }))

    test('select toggles the step used by the remote', async () => {
        await press('right')
        expect(lastValue()).toBeCloseTo(0.51, 5)
        await press('select')
        expect(thumbWidth()).toBe(36)
        await press('right')
        expect(lastValue()).toBeCloseTo(0.511, 5)
        await press('longLeft', 0)
        await press('longLeft', 1)
        expect(lastValue()).toBeCloseTo(0.509, 5)
        await press('select')
        expect(thumbWidth()).toBe(60)
        await press('left')
        expect(lastValue()).toBeCloseTo(0.499, 5)
    })

    test('the remote does not need a button', () => {
        expect(root.root.findAll(node => node.props.title === 'Small Steps')).toEqual([])
    })
})
