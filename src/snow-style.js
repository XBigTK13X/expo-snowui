import { Platform, Dimensions } from 'react-native'
import _ from 'lodash'

const isTV = Platform.isTV
const isAndroid = Platform.OS === 'android'
const isWeb = Platform.OS === 'web'
const isHandheld = isAndroid && !isTV

const getScaleMultiplier = () => {
    const isPortrait = Dimensions.get('window').width < Dimensions.get('window').height + 100

    let scaleMultiplier = 0.75
    let isTablet = false

    if (isTV) {
        scaleMultiplier = 0.5
    } else {
        if (isAndroid) {
            scaleMultiplier = 0.5
            const { width, height } = Dimensions.get('window')
            if (Math.min(width, height) >= 600) {
                isTablet = true
                scaleMultiplier = 0.75
            }
        }
    }

    if (isPortrait) {
        scaleMultiplier = .5
    }
    return {
        scaleMultiplier,
        isPortrait,
        isTablet
    }
}

const scaled = (input) => {
    return Math.round(input * getScaleMultiplier().scaleMultiplier)
}

export function getWindowHeight() {
    return Dimensions.get('window').height
}

export function getWindowWidth() {
    return Dimensions.get('window').width
}

export function createStyle(overrides) {
    const mult = getScaleMultiplier()
    const fontMultiplier = mult.isPortrait ? 1.2 : 1.0
    const textTransformRule = mult.isPortrait ? 'uppercase' : 'none'

    let AppStyle = {
        color: {
            background: '#000000',
            text: '#ebebeb',
            textDark: '#161616',
            active: '#969696',
            hover: '#778bff',
            hoverDark: '#515ea8',
            core: '#db9e2c',
            coreDark: '#88621b',
            outlineDark: '#3f3f3f',
            fade: '#171717',
            transparentDark: '#00000099',
            panel: '#323232',
        },
        fontSize: {
            header: Math.round(40 * fontMultiplier),
            label: Math.round(26 * fontMultiplier)
        },
        pressing: {
            opacity: 0.75
        },
        surface: {
            uhd: {
                width: 3840,
                height: 2160
            },
            fhd: {
                width: 1920,
                height: 1080
            }
        },
        button: {
            borderRadius: 6
        },
        imageButton: {
            wrapper: {
                normal: {
                    height: scaled(520),
                    width: scaled(310)
                },
                wide: {
                    height: scaled(370),
                    width: scaled(450)
                },
                square: {
                    height: scaled(430),
                    width: scaled(380)
                }
            },
            image: {
                normal: {
                    height: scaled(315),
                    width: scaled(260)
                },
                wide: {
                    height: scaled(165),
                    width: scaled(260)
                },
                square: {
                    height: scaled(250),
                    width: scaled(250)
                }
            },
            noTitle: {
                normal: {
                    height: scaled(520 - 315),
                },
                wide: {
                    height: scaled(370 - 165),
                },
                square: {
                    height: scaled(430 - 250),
                }
            },
            fontSize: {
                normal: Math.round(scaled(25) * fontMultiplier),
                small: Math.round(scaled(20) * fontMultiplier)
            },
            textBox: {
                marginTop: isAndroid ? -10 : 0
            }
        },
        textButton: {
            wrapper: {
                normal: {
                    height: scaled(150),
                    width: scaled(300)
                }
            },
            fontSize: {
                normal: Math.round(scaled(25) * fontMultiplier),
                small: Math.round(scaled(20) * fontMultiplier)
            }
        },
        rangeSlider: {
            borderRadius: 16,
            thumbSize: 60,
            smallThumbSize: 36,
            trackSize: 30
        },
        depth: {
            app: 10000,
            modal: 20000,
            overlay: 30000
        }
    }
    if (overrides) {
        AppStyle = _.merge({}, AppStyle, overrides)
    }

    AppStyle.component = {
        break: {
            horizontal: {
                borderBottomColor: AppStyle.color.coreDark,
                borderBottomWidth: 2,
            },
            vertical: {
                borderRightColor: AppStyle.color.coreDark,
                borderRightWidth: 2,
            }
        },
        fillView: {
            default: {
                flex: 1,
                width: '100%'
            },
            flexStart: {
                justifyContent: 'flex-start'
            }
        },
        grid: {
            grid: {},
            row: {
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                width: '100%'
            },
            pager: {
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
            },
        },
        header: {
            fontSize: AppStyle.fontSize.header,
            color: AppStyle.color.text,
            textTransform: textTransformRule,
            margin: 10,
            padding: 10
        },
        imageButton: {
            wrapper: {
                height: AppStyle.imageButton.wrapper.normal.height,
                width: AppStyle.imageButton.wrapper.normal.width,
                margin: 10,
                marginLeft: 'auto',
                marginRight: 'auto',
                borderColor: AppStyle.color.background,
                borderWidth: AppStyle.button.borderRadius,
                outlineStyle: 'none',
                outline: 'none',
            },
            wrapperWide: {
                height: AppStyle.imageButton.wrapper.wide.height,
                width: AppStyle.imageButton.wrapper.wide.width,
            },
            wrapperSquare: {
                height: AppStyle.imageButton.wrapper.square.height,
                width: AppStyle.imageButton.wrapper.square.width
            },
            selected: {
                borderColor: AppStyle.color.active
            },
            focused: {
                borderColor: AppStyle.color.hover
            },
            dull: {
                backgroundColor: AppStyle.color.coreDark,
                borderColor: AppStyle.color.coreDark,
            },
            image: {
                height: AppStyle.imageButton.image.normal.height,
                width: AppStyle.imageButton.image.normal.width,
                marginTop: 5,
                paddingBottom: 5,
                marginLeft: 'auto',
                marginRight: 'auto'
            },
            imageWide: {
                height: AppStyle.imageButton.image.wide.height,
                width: AppStyle.imageButton.image.wide.width,
            },
            imageSquare: {
                height: AppStyle.imageButton.image.square.height,
                width: AppStyle.imageButton.image.square.width,
            },
            text: {
                color: AppStyle.color.textDark,
                fontSize: AppStyle.imageButton.fontSize.normal,
                lineHeight: AppStyle.imageButton.fontSize.normal,
                textTransform: textTransformRule,
                fontWeight: 'bold',
                padding: 0,
                margin: 0,
                textAlign: 'center',
                padding: 5
            },
            smallText: {
                fontSize: AppStyle.imageButton.fontSize.small,
                lineHeight: AppStyle.imageButton.fontSize.small,
                textTransform: textTransformRule
            },
            textWrapper: {
                marginLeft: 'auto',
                marginRight: 'auto',
                marginTop: 5,
                width: '100%',
                height: 80,
                backgroundColor: AppStyle.color.core,
                borderColor: AppStyle.color.core,
                borderRadius: AppStyle.button.borderRadius,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 2
            },
            textOverlayWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
            overlayBack: {
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: AppStyle.color.hover + 'A6',
                justifyContent: 'center',
                alignItems: 'center',
                padding: 10,
                borderRadius: AppStyle.button.borderRadius
            },
            overlayFront: {
                color: '#000000',
                textTransform: textTransformRule,
                textShadowColor: '#ebebeb',
                textShadowOffset: { width: 1, height: 1 },
                textShadowRadius: 2
            }
        },
        input: {
            text: {
                width: scaled(350),
                borderWidth: 2,
                borderColor: AppStyle.color.coreDark,
                backgroundColor: AppStyle.color.core,
                color: AppStyle.color.text,
                margin: 10,
                padding: 10,
                outlineStyle: 'none',
                outline: 'none',
            },
            small: {
                margin: 1,
                padding: 1,
                fontSize: 10
            },
            focused: {
                borderColor: AppStyle.color.hover
            },
        },
        label: {
            fontSize: AppStyle.fontSize.label,
            color: AppStyle.color.text,
            textTransform: textTransformRule,
            margin: 10,
            padding: 10
        },
        modal: {
            default: {
                position: 'absolute',
                right: 0,
                left: 0,
                top: 0,
                bottom: 0,
            },
            black: {
                backgroundColor: AppStyle.color.background
            },
            obscure: {
                backgroundColor: AppStyle.color.transparentDark
            },
            center: {
                justifyContent: 'center',
                alignItems: 'center',
                textAlign: 'center'
            }
        },
        overlay: {
            touchable: {
                width: getWindowWidth(),
                height: getWindowHeight(),
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                right: 0,
                alignItems: 'center',
                justifyContent: 'center',
                outlineStyle: 'none',
                outline: 'none',
                zIndex: AppStyle.depth.overlay,
                elevation: AppStyle.depth.overlay
            },
            black: {
                backgroundColor: 'black'
            },
            transparent: {
                backgroundColor: 'transparent'
            }
        },
        rangeSlider: {
            wrapper: {
                alignItems: "center",
                marginVertical: AppStyle.rangeSlider.trackSize
            },
            trackWrapper: {
                height: AppStyle.rangeSlider.trackSize,
                borderRadius: AppStyle.rangeSlider.borderRadius,
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: "transparent",
                width: mult.isPortrait ? 300 : 400
            },
            leftTrack: {
                height: "100%",
                borderTopLeftRadius: AppStyle.rangeSlider.borderRadius,
                borderBottomLeftRadius: AppStyle.rangeSlider.borderRadius,
                backgroundColor: AppStyle.color.coreDark
            },
            rightTrack: {
                flex: 1,
                height: "100%",
                borderTopRightRadius: AppStyle.rangeSlider.borderRadius,
                borderBottomRightRadius: AppStyle.rangeSlider.borderRadius,
                backgroundColor: AppStyle.color.outlineDark
            },
            thumb: {
                position: "absolute",
                width: AppStyle.rangeSlider.thumbSize,
                height: AppStyle.rangeSlider.thumbSize,
                borderRadius: AppStyle.rangeSlider.thumbSize / 2,
                borderWidth: 4,
                backgroundColor: AppStyle.color.core,
                borderColor: AppStyle.color.coreDark,
                outlineStyle: 'none',
                outline: 'none',
            },
            smallStepButton: {
                marginTop: AppStyle.rangeSlider.trackSize
            },
            smallThumb: {
                width: AppStyle.rangeSlider.smallThumbSize,
                height: AppStyle.rangeSlider.smallThumbSize,
                borderRadius: AppStyle.rangeSlider.smallThumbSize / 2
            }
        },
        safeArea: {
            bottomMargin: 50,
            padding: 30,
            backgroundColor: AppStyle.color.background,
            flex: 1,
            zIndex: AppStyle.depth.app,
            elevation: AppStyle.depth.app
        },
        tabs: {
            panel: {
                backgroundColor: AppStyle.color.panel,
                marginTop: isWeb ? -16 : -18,
                borderRadius: AppStyle.button.borderRadius,
                borderWidth: 1,
                borderColor: 'transparent',
                paddingTop: 30,
                paddingBottom: 30
            }
        },
        target: {
            outer: {
                alignItems: 'center',
                justifyContent: 'center',
            },
            inner: {
                width: 400,
                height: 20,
                borderWidth: AppStyle.button.borderRadius,
                backgroundColor: AppStyle.color.core,
                borderColor: AppStyle.color.core,
                borderRadius: AppStyle.button.borderRadius,
                outlineStyle: 'none',
                outline: 'none',
            },
            focused: {
                borderColor: AppStyle.color.hover,
                backgroundColor: AppStyle.color.hover
            }
        },
        textButton: {
            fadeText: {},
            selected: {
                borderColor: AppStyle.color.active
            },
            focused: {
                borderColor: AppStyle.color.hover
            },
            disabled: {
                opacity: 0.5
            },
            fade: {
                backgroundColor: AppStyle.color.fade
            },
            wrapper: {
                margin: 5,
                width: AppStyle.textButton.wrapper.normal.width,
                height: AppStyle.textButton.wrapper.normal.height,
                backgroundColor: AppStyle.color.core,
                borderWidth: AppStyle.button.borderRadius,
                borderColor: AppStyle.color.core,
                borderRadius: AppStyle.button.borderRadius,
                outlineStyle: 'none',
                outline: 'none',
                justifyContent: 'center',
                alignItems: 'center',
            },
            shortWrapper: {
                margin: 5,
                width: AppStyle.textButton.wrapper.normal.width * .5,
                height: AppStyle.textButton.wrapper.normal.height * .5,
                backgroundColor: AppStyle.color.core,
                borderWidth: AppStyle.button.borderRadius,
                borderColor: AppStyle.color.core,
                borderRadius: AppStyle.button.borderRadius,
                outlineStyle: 'none',
                outline: 'none',
                justifyContent: 'center',
                alignItems: 'center',
            },
            textContainer: {
                height: AppStyle.textButton.wrapper.normal.height,
            },
            shortContainer: {
                height: AppStyle.textButton.wrapper.normal.height * .5,
            },
            text: {
                paddingTop: 20,
                textAlign: 'center',
                height: AppStyle.textButton.wrapper.normal.height,
                width: AppStyle.textButton.wrapper.normal.width,
                color: AppStyle.color.textDark,
                fontSize: AppStyle.textButton.fontSize.normal,
                lineHeight: AppStyle.textButton.fontSize.normal,
                textTransform: textTransformRule,
            },
            shortText: {
                paddingTop: -10,
                textAlign: 'center',
                height: AppStyle.textButton.wrapper.normal.height * .5,
                width: AppStyle.textButton.wrapper.normal.width * .5,
                color: AppStyle.color.textDark,
                fontSize: AppStyle.textButton.fontSize.small,
                lineHeight: AppStyle.textButton.fontSize.small,
                textTransform: textTransformRule,
            },
            smallText: {
                paddingTop: -5,
                fontSize: AppStyle.textButton.fontSize.small,
                lineHeight: AppStyle.textButton.fontSize.small,
                textTransform: textTransformRule
            }
        },
        text: {
            text: {
                color: AppStyle.color.text,
                textTransform: textTransformRule
            },
            normal: {
                margin: 10,
                padding: 10,
                textTransform: textTransformRule
            },
            center: {
                width: '100%',
                alignItems: 'center'
            },
            noSelect: {
                noSelect: {
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    MozUserSelect: 'none',
                    msUserSelect: 'none',
                }
            }
        },
        toggle: {
            center: {
                flex: 1,
                display: 'flex',
                marginLeft: 'auto',
                marginRight: 'auto',
                marginBottom: 30,
                outlineStyle: 'none',
                outline: 'none',
            },
            color: {
                true: AppStyle.color.coreDark,
                false: AppStyle.color.outlineDark,
                thumb: AppStyle.color.core
            }
        }
    }

    AppStyle.isTV = isTV
    AppStyle.isWeb = isWeb
    AppStyle.isAndroid = isAndroid
    AppStyle.isPortrait = mult.isPortrait
    AppStyle.isTablet = mult.isTablet
    AppStyle.isHandheld = isHandheld

    if (overrides) {
        AppStyle = _.merge({}, AppStyle, overrides)
    }

    return AppStyle
}

export default {
    createStyle,
    getWindowHeight,
    getWindowWidth
}