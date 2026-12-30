import React from 'react'
import { TextInput, Pressable, Keyboard } from 'react-native'
import { useStyleContext } from '../../context/snow-style-context'
import { useFocusContext } from '../../context/snow-focus-context'

export const SnowInput = (props) => {
    const { SnowStyle } = useStyleContext(props)
    const inputRef = React.useRef(null)
    const isSubmittingRef = React.useRef(false)
    const isKeyboardOpenRef = React.useRef(false)
    const isUnmountingRef = React.useRef(false)
    const blockOpenRef = React.useRef(false)

    const valueRef = React.useRef(props.value)
    valueRef.current = props.value

    const openKeyboard = () => {
        if (blockOpenRef.current || isSubmittingRef.current || isUnmountingRef.current) {
            return
        }
        isKeyboardOpenRef.current = true
        inputRef.current?.focus()
    }

    const { focusWrap, isFocused, focusRef, focusOn, focusPath } = useFocusContext('text-input', {
        ...props,
        canFocus: true,
        onPress: () => {
            if (isFocused) {
                openKeyboard()
            }
        }
    })

    const isFocusedRef = React.useRef(isFocused)
    isFocusedRef.current = isFocused

    let textStyle = [SnowStyle.component.input.text]
    if (props.short) {
        textStyle.push(SnowStyle.component.input.small)
    }
    if (isFocused) {
        textStyle.push(SnowStyle.component.input.focused)
    }

    const onSubmit = (textValue) => {
        if (isSubmittingRef.current || isUnmountingRef.current) {
            return
        }
        isSubmittingRef.current = true
        blockOpenRef.current = true

        const text = textValue || valueRef.current
        Keyboard.dismiss()
        inputRef.current?.blur()

        if (props.onSubmit) {
            props.onSubmit(text)
        }

        setTimeout(() => {
            isSubmittingRef.current = false
            blockOpenRef.current = false
        }, 500)
    }

    React.useEffect(() => {
        const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
            isKeyboardOpenRef.current = true
        })

        const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
            const wasOpen = isKeyboardOpenRef.current
            isKeyboardOpenRef.current = false
            inputRef.current?.blur()

            if (wasOpen && isFocusedRef.current && !isUnmountingRef.current && !blockOpenRef.current) {
                onSubmit(valueRef.current)
            }
        })

        return () => {
            isUnmountingRef.current = true
            showSubscription.remove()
            hideSubscription.remove()
            Keyboard.dismiss()
        }
    }, [])

    React.useEffect(() => {
        if (!isFocused) {
            blockOpenRef.current = true
            isKeyboardOpenRef.current = false
            // In a browser, dismiss blurs whichever input is active. That can be the one which just took focus.
            if (!SnowStyle.isWeb) Keyboard.dismiss()
            inputRef.current?.blur()
            setTimeout(() => {
                blockOpenRef.current = false
            }, 300)
        }
    }, [isFocused])

    const onChangeText = (textValue) => {
        if (props.onValueChange) {
            props.onValueChange(textValue)
        }
    }

    // Tab and mouse clicks move the browser's focus directly, so the focus context has to catch up
    const onBrowserFocus = () => {
        if (!isFocusedRef.current) {
            focusOn(focusPath)
        }
    }

    // In a browser, the text is the tab stop instead of its wrapper.
    // Remotes and touch screens only focus the wrapper, which then opens the keyboard.
    return focusWrap(
        <Pressable
            ref={focusRef}
            onPress={() => {
                if (isFocused) {
                    openKeyboard()
                }
            }}
            style={textStyle}
            {...(SnowStyle.isWeb ? { tabIndex: -1 } : {})} >
            <TextInput
                ref={inputRef}
                secureTextEntry={props.secureTextEntry}
                style={[textStyle, {
                    flex: 1,
                    width: '100%',
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                    margin: 0,
                    padding: 0
                }]}
                editable={true}
                focusable={SnowStyle.isWeb}
                onFocus={SnowStyle.isWeb ? onBrowserFocus : undefined}
                onChangeText={onChangeText}
                onSubmitEditing={(eventObject) => onSubmit(eventObject.nativeEvent.text)}
                value={props.value}
            />
        </Pressable>
    )
}

export default SnowInput