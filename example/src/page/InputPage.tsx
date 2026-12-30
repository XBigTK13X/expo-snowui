import React from 'react'
import Snow from 'expo-snowui'

// Each call owns the state for a single input, so nothing is shared between them
const useInputState = () => {
  const [value, setValue] = React.useState('')
  const [submitted, setSubmitted] = React.useState('')

  return {
    value,
    submitted,
    inputProps: {
      value,
      onValueChange: setValue,
      onSubmit: setSubmitted
    }
  }
}

const InputState = (props: any) => {
  return (
    <Snow.Text>
      {`${props.name} - Value: [${props.input.value}] Submitted: [${props.input.submitted}]`}
    </Snow.Text>
  )
}

export default function InputPage() {
  const search = useInputState()
  const left = useInputState()
  const middle = useInputState()
  const right = useInputState()

  return (
    <Snow.View>
      <Snow.Label>Component: Input</Snow.Label>
      <Snow.Input focusKey="search" {...search.inputProps} />
      <InputState name="Search" input={search} />
      <Snow.Label>Inputs in a Grid</Snow.Label>
      <Snow.Grid focusKey="multi" itemsPerRow={3}>
        <Snow.Input {...left.inputProps} />
        <Snow.Input {...middle.inputProps} />
        <Snow.Input {...right.inputProps} />
      </Snow.Grid>
      <InputState name="Left" input={left} />
      <InputState name="Middle" input={middle} />
      <InputState name="Right" input={right} />
    </Snow.View>
  )
}
