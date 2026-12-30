import React from 'react'
import Snow from 'expo-snowui'

export default function RangeSliderPage(props: any) {
  const [rangeSliderValue, setRangeSliderValue] = React.useState(0.5)
  const [smallStepValue, setSmallStepValue] = React.useState(0.5)

  return (
    <Snow.View {...props}>
      <Snow.Label>Component: Range Slider</Snow.Label>
      <Snow.Target focusKey="placeholder" />
      <Snow.RangeSlider focusKey="range" onValueChange={setRangeSliderValue} percent={rangeSliderValue} />
      <Snow.Label>Small Step: {smallStepValue.toFixed(3)}</Snow.Label>
      <Snow.Text>Press OK on a remote, or the button below the slider, to toggle small steps.</Snow.Text>
      <Snow.RangeSlider focusKey="small-range" smallStep={0.001} onValueChange={setSmallStepValue} percent={smallStepValue} />
    </Snow.View>
  )
}
