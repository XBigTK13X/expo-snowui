global.IS_REACT_ACT_ENVIRONMENT = true
// use-debounce never fires its timers when there is no window
global.window = global
global.requestAnimationFrame = (callback) => setTimeout(callback, 0)

const consoleError = console.error
console.error = (...args) => {
    if (String(args[0]).includes('react-test-renderer is deprecated')) return
    consoleError(...args)
}
