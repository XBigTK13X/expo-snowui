import React from 'react';

import { prettyLog } from '../util'

import { useNavigationContext } from './snow-navigation-context'
import { useFocusAppContext } from './snow-focus-context'

const LayerContext = React.createContext({});

export function useLayerContext() {
    let value = React.useContext(LayerContext);
    if (!value) {
        throw new Error('useLayerContext must be wrapped in a <LayerContextProvider />');
    }
    return value;
}

export function LayerContextProvider(props) {
    const {
        focusOn,
        findFocusWithin,
        resetFocusStart,
        getActiveFocusedHash
    } = useFocusAppContext()
    const {
        blockBackAction,
        navRemove,
        navUpdate
    } = useNavigationContext()

    const DEBUG = props.DEBUG_LAYERS

    const [modalPayloads, setModalPayloads] = React.useState([])
    const [overlayPayload, setOverlayPayload] = React.useState(null)
    // What was focused when each open modal was pushed, from bottom to top
    const premodalHashesRef = React.useRef([])
    // The focus path of each open modal, by depth. The bottom modal has a depth of 1.
    const modalPathsRef = React.useRef({})

    React.useEffect(() => {
        blockBackAction(!!modalPayloads?.length)
    }, [modalPayloads])

    const openOverlay = (payload) => {
        if (DEBUG) {
            prettyLog({ context: 'layer', action: 'openOverlay', overlayPayload, payload })
        }
        setOverlayPayload(payload)
    }

    const closeOverlay = () => {
        if (DEBUG) {
            prettyLog({ context: 'layer', action: 'closeOverlay', overlayPayload })
        }
        setOverlayPayload(null)
    }

    const pushModal = (payload) => {
        if (DEBUG) {
            prettyLog({ context: 'layer', action: 'pushModal', modalPayloads, payload })
        }
        premodalHashesRef.current.push(getActiveFocusedHash())
        if (payload?.focusPath) focusOn(payload?.focusPath)
        setModalPayloads((prev) => [...prev, payload])
    }

    const popModal = () => {
        if (DEBUG) {
            prettyLog({ context: 'layer', action: 'popModal', modalPayloads })
        }
        setModalPayloads((prev) => {
            let result = [...prev]
            if (result.length) result.pop()
            return result
        })
        // The modals could have already been cleared, which also restored focus
        if (!premodalHashesRef.current.length) return
        const premodalHash = premodalHashesRef.current.pop()
        const depth = premodalHashesRef.current.length
        // A modal can be pushed before the one underneath has claimed focus.
        // Then the premodal hash is still an element on the page, which is not where focus belongs.
        restoreFocus(depth ? findFocusWithin(modalPathsRef.current[depth], premodalHash) : premodalHash)
    }

    const restoreFocus = (target) => {
        resetFocusStart()
        if (target) {
            navUpdate({ focusedHash: target })
        } else {
            navRemove('focusedHash')
        }
    }
    const clearModals = () => {
        setModalPayloads([])
        if (!premodalHashesRef.current.length) return
        const pageHash = premodalHashesRef.current[0]
        premodalHashesRef.current = []
        restoreFocus(pageHash)
    }

    const setModalPath = (depth, focusPath) => {
        modalPathsRef.current[depth] = focusPath
    }

    if (DEBUG === 'verbose') {
        prettyLog({ context: 'layer', action: 'render', modalPayloads, overlayPayload })
    }

    const context = {
        DEBUG_LAYERS: DEBUG,
        openOverlay,
        closeOverlay,
        overlayPayload,
        pushModal,
        popModal,
        clearModals,
        setModalPath,
        modalPayloads
    }
    return (
        <LayerContext.Provider style={{ flex: 1 }} value={context}>
            {props.children}
        </LayerContext.Provider>
    )
}

export default LayerContextProvider