import React from 'react'
import { useWindowDimensions } from 'react-native'
import _ from 'lodash'
import { createStyle, getWindowHeight, getWindowWidth } from '../snow-style'

const StyleContext = React.createContext({})

// Merging walks the entire style tree, and it used to run on every render of every component given a snowStyle.
// The result is shared, so neither SnowStyle nor a snowStyle override should be mutated in place.
const mergedStyles = new WeakMap()

const mergeStyle = (baseStyle, overrides) => {
    if (typeof overrides !== 'object') {
        return _.merge({}, baseStyle, overrides)
    }
    let mergedByOverride = mergedStyles.get(baseStyle)
    if (!mergedByOverride) {
        mergedByOverride = new WeakMap()
        mergedStyles.set(baseStyle, mergedByOverride)
    }
    let merged = mergedByOverride.get(overrides)
    if (!merged) {
        merged = _.merge({}, baseStyle, overrides)
        mergedByOverride.set(overrides, merged)
    }
    return merged
}

export function useStyleContext(componentProps) {
    let value = React.useContext(StyleContext)
    if (!value) {
        throw new Error('useStyleContext must be wrapped in a <StyleContextProvider />')
    }
    if (componentProps?.snowStyle) {
        value = { ...value }
        value.SnowStyle = mergeStyle(value.SnowStyle, componentProps.snowStyle)
    }
    if (componentProps?.snowConfig) {
        value = { ...value }
        value.SnowConfig = _.merge({}, value.SnowConfig, componentProps.snowConfig)
    }
    return value
}

const AppConfig = {
    inputDebounceMilliseconds: 700
}

export function StyleContextProvider(props) {
    const { width, height } = useWindowDimensions()

    const style = React.useMemo(() => {
        return createStyle(props.snowStyle)
    }, [width, height, props.snowStyle])

    let config = AppConfig
    if (props.snowConfig) {
        config = { ...config, ...props.snowConfig }
    }

    const context = React.useMemo(() => ({
        SnowStyle: style,
        SnowConfig: config,
        getWindowHeight,
        getWindowWidth,
    }), [style, config])

    return (
        <StyleContext.Provider value={context}>
            {props.children}
        </StyleContext.Provider>
    )
}

export default StyleContextProvider