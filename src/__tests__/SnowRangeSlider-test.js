import React from 'react'
import { StyleSheet } from 'react-native'
import { act, fireEvent, render, runActions, screen, AppStyle } from './test-utils'

import SnowRangeSlider from '../component/wired/snow-range-slider'

// With a width of 400, one normal step is 4 pixels. The track starts at x = 0
const WIDTH = 400
const { thumbSize, smallThumbSize } = AppStyle.rangeSlider

let onValueChange = null

const Page = (props) => {
  const [percent, setPercent] = React.useState(0.5)
  onValueChange.mockImplementation(setPercent)
  return <SnowRangeSlider focusKey="range" focusStart width={WIDTH} percent={percent} onValueChange={onValueChange} {...props} />
}

const track = () => screen.container.queryAll(node => node.props.onResponderGrant && node.props.onMoveShouldSetResponderCapture
  && StyleSheet.flatten(node.props.style)?.width === WIDTH)[0]

// Goes through the real PanResponder, which needs a history of the touch to work with
let timestamp = 0
const send = (name, pageX) => act(async () => {
  timestamp += 16
  track().props[name]({
    nativeEvent: { pageX, touches: [] },
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: timestamp,
      touchBank: [{
        touchActive: true,
        startPageX: pageX, startPageY: 0, startTimeStamp: timestamp,
        currentPageX: pageX, currentPageY: 0, currentTimeStamp: timestamp,
        previousPageX: pageX, previousPageY: 0, previousTimeStamp: timestamp
      }]
    }
  })
})

const drag = async (...positions) => {
  await send('onResponderGrant', positions[0])
  for (const position of positions.slice(1)) await send('onResponderMove', position)
  await send('onResponderEnd', positions.at(-1))
  await send('onResponderRelease', positions.at(-1))
}

const hasThumb = (size) => track().queryAll(node => {
  const style = StyleSheet.flatten(node.props.style)
  return style?.position === 'absolute' && style?.width === size
}).length === 1

const lastValue = () => onValueChange.mock.calls.at(-1)[0]

beforeEach(() => { onValueChange = jest.fn() })

describe('SnowRangeSlider', () => {
  test('without smallStep, there is no button and dragging follows the finger', async () => {
    await render(<Page />, { enableFocus: false })
    expect(screen.queryByText('Small Steps')).toBeNull()
    await drag(200, 300)
    expect(hasThumb(thumbSize)).toBe(true)
    expect(lastValue()).toBeCloseTo(0.75, 5)
  })

  test('the button toggles small drags', async () => {
    await render(<Page smallStep={0.001} />, { enableFocus: false })
    await drag(200, 300)
    expect(lastValue()).toBeCloseTo(0.75, 5)

    await fireEvent.press(screen.getByText('Small Steps'))
    expect(hasThumb(smallThumbSize)).toBe(true)

    // Touching without dragging does not move the thumb
    onValueChange.mockClear()
    await drag(100)
    expect(onValueChange).not.toHaveBeenCalled()

    await drag(100, 120, 140)
    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(lastValue()).toBeCloseTo(0.76, 5)

    await fireEvent.press(screen.getByText('Small Steps'))
    expect(hasThumb(thumbSize)).toBe(true)
    await drag(40)
    expect(lastValue()).toBeCloseTo(0.1, 5)
  })

  test('Enter toggles small steps while focused', async () => {
    await render(<Page smallStep={0.001} />)
    await runActions('PR')
    expect(hasThumb(smallThumbSize)).toBe(true)
    expect(lastValue()).toBeCloseTo(0.501, 5)
    await runActions('PR')
    expect(lastValue()).toBeCloseTo(0.511, 5)
  })
})
