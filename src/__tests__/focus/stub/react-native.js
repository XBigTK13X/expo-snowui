const React = require('react')

// Tests read and control the native side through this object
const native = {
    remoteHandler: null,
    backHandler: null,
    measured: [],
    scrolls: [],
    positions: {}
}

const component = (name) => {
    const Component = React.forwardRef((props, ref) => {
        const { children, ...rest } = props
        React.useImperativeHandle(ref, () => ({
            testID: props.testID ?? name,
            focus: () => { },
            blur: () => { },
            scrollTo: (target) => { native.scrolls.push(target.y) }
        }))
        return React.createElement(name, rest, children)
    })
    Component.displayName = name
    return Component
}

module.exports = {
    native,
    Platform: { OS: 'android', isTV: true },
    Dimensions: { get: () => ({ width: 1920, height: 1080 }) },
    useWindowDimensions: () => ({ width: 1920, height: 1080 }),
    BackHandler: {
        addEventListener: (eventName, handler) => {
            native.backHandler = handler
            return { remove: () => { } }
        }
    },
    useTVEventHandler: (handler) => { native.remoteHandler = handler },
    findNodeHandle: (ref) => ref.testID,
    UIManager: {
        measureLayout: (node, relativeTo, onFail, onSuccess) => {
            native.measured.push(node)
            onSuccess(0, native.positions[node] ?? 0, 100, 100)
        }
    },
    PanResponder: { create: () => ({ panHandlers: {} }) },
    Keyboard: { addListener: () => ({ remove: () => { } }), dismiss: () => { } },
    Animated: { Value: class { }, View: component('AnimatedView') },
    Easing: {},
    View: component('View'),
    Text: component('Text'),
    Pressable: component('Pressable'),
    ScrollView: component('ScrollView'),
    TextInput: component('TextInput'),
    TouchableOpacity: component('TouchableOpacity')
}
