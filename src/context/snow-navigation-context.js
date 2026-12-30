import React from 'react'
import { Platform } from 'react-native'
import { useDebounce } from 'use-debounce'

import { useInputContext } from './snow-input-context'

import util, { prettyLog } from '../util'

const NavigationContext = React.createContext({});

export function useNavigationContext() {
    const value = React.useContext(NavigationContext);
    if (!value) {
        throw new Error('useNavigationContext must be wrapped in a <NavigationContextProvider />');
    }
    return value;
}

// A route has three components
// A `path`, the string that will be visisble in a brower as the URL
// A `routeParams`, the object that will be serialized as the query in a browser
// A `page`, the React function that will render an element when the route is active


/*
The idea is that an app will pass in the same
lookup object anything uses to reference other pages in the app.

This cannot be the same as the lookup that references the page components,
or it would create an import cycle
*/

/*
    Relevant props
    initialRoutePath - The path to load when first running the app
    resetRoutePath - The path to load when resetting the navigation context
    routePaths - A map of string IDs to relative paths
    routePages - A map of string IDs to page components
*/
export function NavigationContextProvider(props) {
    const DEBUG = props.DEBUG_NAVIGATION

    const { addBackListener, removeBackListener } = useInputContext()

    const blockBackActionRef = React.useRef(false)

    const blockBackAction = (block) => {
        blockBackActionRef.current = block
    }

    const [isReady, setIsReady] = React.useState(false)

    const [pageLookup, setPageLookup] = React.useState({})
    const [initialPath, setInitialPath] = React.useState(null)

    const [navigationHistory, setNavigationHistory] = React.useState(null)
    const navigationHistoryRef = React.useRef(null)

    const popInProgressRef = React.useRef(false)

    // Debounce the history so children only see the "settled" state (e.g. after multiple unmounts)
    const [debouncedHistory] = useDebounce(navigationHistory, 100)

    React.useEffect(() => {
        navigationHistoryRef.current = navigationHistory
    }, [navigationHistory])

    React.useEffect(() => {
        let lookup = {}
        if (!props.routePaths) {
            console.log(`routePaths is required for SnowNavigationContext`)
        }
        for (let pathKey of Object.keys(props.routePaths)) {
            lookup[props.routePaths[pathKey]] = {
                pathKey
            }
            if (props.routePaths[pathKey] === props.initialRoutePath) {
                lookup['/'] = { pathKey }
            }
        }

        if (!props.routePages) {
            console.log(`routePages is required for SnowNavigationContext`)
        }
        for (let pageKey of Object.keys(props.routePages)) {
            if (lookup[pageKey]) {
                lookup[pageKey].page = props.routePages[pageKey]
                if (pageKey === props.initialRoutePath) {
                    lookup['/'].page = props.routePages[pageKey]
                }
            }
        }

        if (!props.initialRoutePath) {
            console.log(`initialRoutePath is required for SnowNavigationContext`)
        }

        let initialRoute = props.initialRoutePath
        let initialParams = {}

        if (Platform.OS === 'web') {
            initialRoute = window.location.pathname;
            initialParams = util.queryToObject(window.location.search)
        }

        setNavigationHistory([{
            routePath: initialRoute,
            routeParams: initialParams
        }])
        setInitialPath(initialRoute)
        setPageLookup(lookup)
        setIsReady(true)
    }, [props.initialRoutePath, props.routePaths, props.routePages])

    const navPush = (payload) => {
        if (typeof payload !== 'object') {
            throw new Error('navPush must be called with an object of the form {path,params,func,replace}')
        }
        let foundPath = payload.path
        let foundParams = payload.params
        let foundFunc = payload.func
        let foundReplace = payload.replace

        if (foundPath === undefined) {
            foundPath = navigationHistoryRef.current.at(-1).routePath
        }

        if (foundParams === undefined) {
            foundParams = {}
        } else {
            foundParams = { ...foundParams }
        }

        if (foundFunc === undefined) {
            foundFunc = true
        }

        if (foundReplace === undefined) {
            foundReplace = true
        }

        const func = () => {
            setNavigationHistory((prev) => {
                let result = [...prev]
                if (result.at(-1).routePath === foundPath && foundReplace) {
                    result.at(-1).routeParams = foundParams
                    if (Platform.OS === 'web') {
                        window.history.replaceState(foundParams, '', util.stateToUrl(foundPath, foundParams))
                    }
                } else {
                    result.push({ routePath: foundPath, routeParams: foundParams })
                    if (Platform.OS === 'web') {
                        window.history.pushState(foundParams, '', util.stateToUrl(foundPath, foundParams))
                    }
                }
                if (DEBUG) {
                    prettyLog({ context: 'navigation', action: 'navPush', payload, foundPath, foundParams, foundFunc, prev, result })
                }
                return result
            })
        }
        if (foundFunc) {
            return func
        }
        return func()
    }

    const navPop = (isFunc) => {
        const func = () => {
            popInProgressRef.current = true
            setNavigationHistory((prev) => {
                let result = [...prev]
                if (result.length > 1) {
                    result.pop()
                }
                if (DEBUG) {
                    prettyLog({ context: 'navigation', action: 'navPop', prev, result })
                }
                return result
            })
            setTimeout(() => { popInProgressRef.current = false }, 0)
        }
        if (isFunc) {
            return func
        }
        return func()
    }

    const navReset = (isFunc) => {
        const resetPath = props.resetRoutePath ? props.resetRoutePath : props.initialRoutePath
        const func = () => {
            if (DEBUG) {
                prettyLog({ context: 'navigation', action: 'navReset', navigationHistory, resetPath, props })
            }
            setNavigationHistory([{
                routePath: resetPath,
                routeParams: {}
            }])
        }
        if (isFunc) {
            return func
        }
        return func()
    }

    // TODO If navigation blocked, Android back does nothing.
    React.useEffect(() => {
        addBackListener('navigation-context', () => {
            if (DEBUG) {
                prettyLog({ context: 'navigation', action: 'backListener', blockBackAction: blockBackActionRef.current })
            }
            if (blockBackActionRef.current) {
                // For example: When a modal is shown, prevent default event handlers from exiting the app/page
                return true
            }
            if (navigationHistoryRef.current.length > 1) {
                navPop();
                return true;
            }
            return false;
        })
        return () => {
            removeBackListener('navigation-context')
        }
    }, [])

    React.useEffect(() => {
        if (navigationHistory?.at(-1) && !pageLookup[navigationHistory?.at(-1)?.routePath]?.page) {
            if (DEBUG) {
                prettyLog({ context: 'navigation', action: 'route 404', pageLookup, currentRoute: navigationHistory?.at(-1) })
            }
            navReset()
        }
    }, [pageLookup, navigationHistory])

    // Several updates can be queued before the next render.
    // Each has to build on the one before it, or it would bring back params that were just changed or removed.
    const updateRouteParams = (getParams) => {
        setNavigationHistory((prev) => {
            if (!prev?.length) return prev
            const result = [...prev]
            const route = result.at(-1)
            // In place for the same reason as navPush, see the comment on the context below
            route.routeParams = getParams(route.routeParams || {})
            if (Platform.OS === 'web') {
                window.history.replaceState(route.routeParams, '', util.stateToUrl(route.routePath, route.routeParams))
            }
            if (DEBUG) {
                prettyLog({ context: 'navigation', action: 'updateRouteParams', prev, result })
            }
            return result
        })
    }

    const navUpdate = ((delta) => {
        if (popInProgressRef.current) return
        updateRouteParams((params) => ({ ...params, ...delta }))
    })

    const navRemove = ((urlParam) => {
        if (popInProgressRef.current) return
        updateRouteParams((params) => {
            const result = { ...params }
            delete result[urlParam]
            return result
        })
    })

    // navPush replaces routeParams on the existing history entry in place.
    // Because debouncedHistory shares that entry, param changes (focus moves, tabs, grid pages) are visible
    // on the very next render instead of after the debounce. Do not make that update immutable,
    // it would delay every focus move by the debounce and drop rapid presses.
    //
    // The debounce then settles with a new array that holds the same entries.
    // Keying on the entry and its params, instead of the array, stops that from rendering every consumer again.
    const currentEntry = debouncedHistory?.at(-1)
    const context = React.useMemo(() => {
        const currentRoute = { ...currentEntry }
        return {
            DEBUG_NAVIGATION: DEBUG,
            currentRoute,
            CurrentPage: pageLookup[currentRoute.routePath]?.page,
            navPush,
            navPop,
            navReset,
            navRemove,
            navUpdate,
            blockBackAction,
            navigationHistory: debouncedHistory
        }
    }, [
        currentEntry,
        currentEntry?.routeParams,
        debouncedHistory?.length,
        pageLookup,
        DEBUG,
        props.initialRoutePath,
        props.resetRoutePath
    ])

    if (!isReady || !debouncedHistory) {
        if (DEBUG) {
            prettyLog({ context: 'navigation', action: 'render short circuit', initialPath, pageLookup, navigationHistory, props })
        }
        return <></>
    }

    if (DEBUG === 'verbose') {
        prettyLog({ context: 'navigation', action: 'render', currentRoute: context.currentRoute, CurrentPage: context.CurrentPage })
    }

    return (
        <NavigationContext.Provider
            style={{ flex: 1 }}
            value={context}>
            {props.children}
        </NavigationContext.Provider>
    );
}

export default NavigationContextProvider