import React from "react"
import {
    PanResponder,
    Platform,
    Pressable,
    View
} from "react-native"
import { useDebouncedCallback } from 'use-debounce'
import { useInputContext } from '../../context/snow-input-context'
import { useFocusContext } from '../../context/snow-focus-context'
import { useStyleContext } from '../../context/snow-style-context'
import SnowTextButton from './snow-text-button'

const min = 0.0
const max = 1.0
const step = 0.01

// This is a tricky component because props.value can be debounced
// The numerical value the component provides is `percent`
// This is a float between 0.0 and 1.0, to ease multiplication

// The slider has two primary components, the thumb and the track.
// The thumb's position within the track determines the `percent` used throughout the component
// However, that position can also be decided by the parent by passing in a percent
// When the component is being manually updated, then parent updates should be ignored
// Otherwise the parent should take priority

// When props.smallStep is provided, the slider can toggle between normal and small steps
// TV remote or keyboard: press OK/Enter while focused. Everywhere else: press the button below the track
// Dragging is normally absolute, the thumb jumps to the finger. One pixel can be larger than a small step
// So in small mode dragging is relative, the distance that covers one normal step applies one small step

// I first tried @react-native-community/slider
// It did not offer enough customization of the track and thumb

// I then tried @react-native-assets/slider
// It completely breaks in Android or Web, depending on the version of react I override it to use

// After a handful of other libraries still had problems, I rolled my own

export const SnowRangeSlider = (props) => {
    const { SnowStyle, SnowConfig } = useStyleContext(props)
    const { addActionListener, removeActionListener } = useInputContext()
    const {
        focusWrap,
        focusPath,
        isFocused
    } = useFocusContext('slider', {
        ...props,
        // The action listener below handles the press. This only stops the focus context from logging it as unhandled
        onPress: props.onPress ?? (props.smallStep > 0 ? () => { } : undefined),
        canFocus: true,
        trapFocusLeft: true,
        trapFocusRight: true
    })

    const isInteractingRef = React.useRef(false)
    const blockNextPropUpdateRef = React.useRef(false)

    const isFocusedRef = React.useRef(isFocused)
    React.useEffect(() => { isFocusedRef.current = isFocused }, [isFocused])
    const [percent, setPercent] = React.useState(() => typeof props.percent === 'number' ? props.percent : 0)
    const percentRef = React.useRef(typeof props.percent === 'number' ? props.percent : 0)
    const [applyStepInterval, setApplyStepInterval] = React.useState(null)
    const applyIntervalRef = React.useRef(applyStepInterval)

    // The pan and action handlers are only created on mount, so they read the latest values through refs
    const smallStepRef = React.useRef(null)
    smallStepRef.current = props.smallStep > 0 ? props.smallStep : null
    const [smallMode, setSmallMode] = React.useState(false)
    const smallModeRef = React.useRef(false)
    const smallDragRef = React.useRef(null)

    const trackRef = React.useRef(null)
    const trackXRef = React.useRef(0)

    let sliderWidth = SnowStyle.component.rangeSlider.trackWrapper.width
    if (props.width) {
        sliderWidth = props.width
    }

    const sliderWidthRef = React.useRef(sliderWidth)
    sliderWidthRef.current = sliderWidth

    let onValueChange = props.onValueChange
    if (props.debounce) {
        onValueChange = useDebouncedCallback(props.onValueChange, SnowConfig.inputDebounceMilliseconds)
    }

    const clamp = (v) => Math.min(max, Math.max(min, v))

    const updateFromPageX = (pageX) => {
        let x = pageX - trackXRef.current
        if (x < 0) x = 0
        if (x > sliderWidth) x = sliderWidth
        const next = clamp(x / sliderWidth)
        percentRef.current = next
        setPercent(next)
    }

    const endInteraction = () => {
        isInteractingRef.current = false
        blockNextPropUpdateRef.current = true
        onValueChange(percentRef.current)
    }

    const isSmall = () => smallStepRef.current !== null && smallModeRef.current

    const getStep = () => isSmall() ? smallStepRef.current : step

    const toggleSmallMode = () => {
        if (smallStepRef.current === null) return
        smallModeRef.current = !smallModeRef.current
        setSmallMode(smallModeRef.current)
    }

    // Only used while in small mode
    const startSmallDrag = (pageX) => {
        smallDragRef.current = { startX: pageX, startPercent: percentRef.current, changed: false }
    }

    const moveSmallDrag = (pageX) => {
        const drag = smallDragRef.current
        const steps = Math.round((pageX - drag.startX) / (sliderWidthRef.current * step))
        const next = clamp(drag.startPercent + steps * smallStepRef.current)
        if (next === percentRef.current) return
        drag.changed = true
        percentRef.current = next
        setPercent(next)
    }

    const endDrag = () => {
        const drag = smallDragRef.current
        smallDragRef.current = null
        // Touching the track in small mode without dragging has nothing to report
        if (drag && !drag.changed) {
            isInteractingRef.current = false
            return
        }
        endInteraction()
    }

    const panRef = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,

            onPanResponderGrant: (event) => {
                isInteractingRef.current = true
                if (isSmall()) {
                    startSmallDrag(event.nativeEvent.pageX)
                    return
                }
                updateFromPageX(event.nativeEvent.pageX)
            },

            onPanResponderMove: (event) => {
                if (!isInteractingRef.current) return
                if (smallDragRef.current) {
                    moveSmallDrag(event.nativeEvent.pageX)
                    return
                }
                updateFromPageX(event.nativeEvent.pageX)
            },

            // End always runs before Release. The small drag is already cleared by then, so only End should report it
            onPanResponderRelease: () => {
                if (isSmall()) return
                endInteraction()
            },

            onPanResponderEnd: () => {
                endDrag()
            },

            onPanResponderTerminate: () => {
                if (smallDragRef.current) endDrag()
            }
        })
    )

    React.useEffect(() => {
        if (isInteractingRef.current) {
            return
        }

        if (blockNextPropUpdateRef.current) {
            blockNextPropUpdateRef.current = false
            return
        }

        percentRef.current = props.percent
        setPercent(props.percent)
    }, [props.percent])

    React.useEffect(() => {
        percentRef.current = percent
    }, [percent])

    React.useEffect(() => {
        applyIntervalRef.current = applyStepInterval
    }, [applyStepInterval])

    const applyStep = (amount) => {
        let result = percentRef.current + amount
        if (result < min) result = min
        if (result > max) result = max
        percentRef.current = result
        setPercent(result)
    }

    const longPress = (amount) => {
        clearInterval(applyIntervalRef.current)
        applyStep(amount)
        setApplyStepInterval(setInterval(() => applyStep(amount), 100))
    }

    React.useEffect(() => {
        const actionListenerKey = addActionListener(props.focusKey ?? 'range-slider', {
            onPress: () => {
                if (isFocusedRef.current) toggleSmallMode()
            },
            onRight: () => {
                if (isFocusedRef.current) {
                    isInteractingRef.current = true
                    applyStep(getStep())
                    clearInterval(applyIntervalRef.current)
                    endInteraction()
                }
            },
            onLongRightStart: () => {
                if (isFocusedRef.current) {
                    isInteractingRef.current = true
                    longPress(getStep() * 2)
                }
            },
            onLongRightEnd: () => {
                clearInterval(applyIntervalRef.current)
                endInteraction()
            },
            onLeft: () => {
                if (isFocusedRef.current) {
                    isInteractingRef.current = true
                    applyStep(-getStep())
                    clearInterval(applyIntervalRef.current)
                    endInteraction()
                }
            },
            onLongLeftStart: () => {
                if (isFocusedRef.current) {
                    isInteractingRef.current = true
                    longPress(-getStep() * 2)
                }
            },
            onLongLeftEnd: () => {
                clearInterval(applyIntervalRef.current)
                endInteraction()
            },
        })
        return () => removeActionListener(actionListenerKey)
    }, [])

    let thumbX = percentRef.current * sliderWidth

    const trackWrapperStyle = [
        SnowStyle.component.rangeSlider.trackWrapper,
        { width: sliderWidth }
    ]

    const leftTrackStyle = [
        SnowStyle.component.rangeSlider.leftTrack,
        { width: thumbX }
    ]

    const normalThumb = SnowStyle.component.rangeSlider.thumb
    const showSmall = props.smallStep > 0 && smallMode
    const thumb = showSmall ? SnowStyle.component.rangeSlider.smallThumb : normalThumb

    let thumbStyle = [
        normalThumb,
        showSmall && thumb,
        { left: thumbX - thumb.width / 2 }
    ]

    if (isFocused) {
        thumbStyle.push({
            backgroundColor: SnowStyle.color.hover,
            borderColor: SnowStyle.color.hoverDark
        })
    }

    return (
        <View style={SnowStyle.component.rangeSlider.wrapper}>
            <View
                ref={trackRef}
                onLayout={() => {
                    trackRef.current?.measureInWindow((x) => {
                        trackXRef.current = x
                    })
                }}
                {...panRef.current.panHandlers}
                style={trackWrapperStyle}
            >
                <View style={leftTrackStyle} />
                <View style={SnowStyle.component.rangeSlider.rightTrack} />
                {focusWrap(<Pressable
                    style={thumbStyle}
                    hitSlop={showSmall ? (normalThumb.width - thumb.width) / 2 : undefined}
                    focusKey={'thumb'}
                    parentPath={focusPath}
                />)}
            </View>
            {props.smallStep > 0 && !Platform.isTV ? (
                <SnowTextButton
                    parentPath={focusPath}
                    focusKey="small-step"
                    snowStyle={props.snowStyle}
                    style={SnowStyle.component.rangeSlider.smallStepButton}
                    title="Small Steps"
                    selected={smallMode}
                    onPress={toggleSmallMode}
                />
            ) : null}
        </View>
    )
}

export default SnowRangeSlider