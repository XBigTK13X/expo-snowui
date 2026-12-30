import React from 'react'
import { ParentPathContext, useFocusContext } from '../../context/snow-focus-context'
import { useInputContext } from '../../context/snow-input-context'
import { useLayerContext } from '../../context/snow-layer-context'
import { useStyleContext } from '../../context/snow-style-context'

import SnowView from './snow-view'
import SnowFillView from '../snow-fill-view'
import SnowText from '../snow-text'

export const SnowModal = (props) => {
    const { SnowStyle } = useStyleContext(props)
    const { addBackListener, removeBackListener } = useInputContext()
    const { modalPayloads, setModalPath } = useLayerContext()
    // Stacked modals need different paths.
    // Otherwise they share a focus boundary, and focus can move from the top modal into one underneath.
    const componentName = props.depth ? `modal-${props.depth}` : 'modal'
    const { focusPath, focusWrap, focusOn } = useFocusContext(componentName, {
        ...props,
        boundary: props.boundary ?? 'modal'
    })

    if (!props.onRequestClose) {
        return <SnowText>SnowModal requires an onRequestClose prop</SnowText>
    }

    // Every back listener hears each press, but only the top modal should close.
    // Modals rendered directly, instead of with pushModal, have no depth and always respond.
    const isCoveredRef = React.useRef(false)
    isCoveredRef.current = !!props.depth && props.depth < modalPayloads.length

    React.useEffect(() => {
        if (props.depth) setModalPath(props.depth, focusPath)
        const backListenerKey = addBackListener(() => {
            if (isCoveredRef.current) return false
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