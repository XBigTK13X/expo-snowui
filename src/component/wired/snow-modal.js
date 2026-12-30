import React from 'react'
import { ParentPathContext, useFocusContext } from '../../context/snow-focus-context'
import { useInputContext } from '../../context/snow-input-context'
import { useStyleContext } from '../../context/snow-style-context'

import SnowView from './snow-view'
import SnowFillView from '../snow-fill-view'
import SnowText from '../snow-text'

export const SnowModal = (props) => {
    const { SnowStyle } = useStyleContext(props)
    const { addBackListener, removeBackListener } = useInputContext()
    const { focusPath, focusWrap, focusOn } = useFocusContext('modal', {
        ...props,
        boundary: props.boundary ?? 'modal'
    })

    if (!props.onRequestClose) {
        return <SnowText>SnowModal requires an onRequestClose prop</SnowText>
    }

    React.useEffect(() => {
        const backListenerKey = addBackListener(() => {
            props.onRequestClose()
            return true
        })
        return () => {
            removeBackListener(backListenerKey)
        }
    }, [])

    let style = [SnowStyle.component.modal.default]
    let depth = SnowStyle.depth.modal + props.depth
    style.push({
        elevation: depth,
        zIndex: depth
    })
    if (props.obscure) {
        style.push(SnowStyle.component.modal.obscure)
    }
    else if (props.transparent !== true) {
        style.push(SnowStyle.component.modal.black)
    }

    if (props.center) {
        style.push(SnowStyle.component.modal.center)
    }
    if (props.style) {
        style.push(props.style)
    }
    // Modals render outside of the page that opened them, so there is no page path to inherit.
    // Content inherits the modal's path by default, and can still override it with a parentPath prop.
    return (
        <ParentPathContext.Provider value={focusPath}>
            <SnowFillView
                scroll={props.scroll}
                style={style}
            >
                {props.render({ ...props, parentPath: focusPath })}
            </SnowFillView>
        </ParentPathContext.Provider>
    )
}

export default SnowModal