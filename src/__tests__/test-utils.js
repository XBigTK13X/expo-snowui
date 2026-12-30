import { act, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { createSnowApp } from '../snow-app';
import SnowStyle from '../snow-style';
import SnowView from '../component/wired/snow-view';

const SnowApp = createSnowApp({
    sentryUrl: null,
    appName: 'snowui-test',
    appVersion: '1.0.0'
});

const styleOverrides = {
    color: {
        hover: 'rgba(44, 219, 175, 1)',
        hoverDark: 'rgba(23, 116, 92, 1)',
        core: 'rgba(91, 34, 184, 1)',
        coreDark: 'rgba(62, 32, 110, 1)',
    }
};

export const AppStyle = SnowStyle.createStyle(styleOverrides);

// Navigation and focus both debounce by 100ms, and mounting goes through a few of those in a row
const MOUNT = 450;

export const wait = async (milliseconds) => {
    const end = Date.now() + milliseconds;
    while (Date.now() < end) {
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)) });
    }
};

const routes = { testPage: '/test/page' };

// The app is only given pages, so the element under test is passed through here
let currentElement = null;
const pages = { [routes.testPage]: () => null };

const customRender = async (element, { enableFocus = true } = {}) => {
    // The web navigation keeps the focused element in the url, which outlives each test
    window.history.replaceState(null, '', '/');
    currentElement = element;
    const result = await render(
        <SnowApp
            ENABLE_FOCUS={enableFocus}
            snowStyle={styleOverrides}
            routePaths={routes}
            routePages={pages}
            initialRoutePath={routes.testPage}
        >
            <SnowView focusKey="page">{currentElement}</SnowView>
        </SnowApp>
    );
    await wait(MOUNT);
    return result;
};

const hostText = (node) => typeof node === 'string' ? node : node.children.map(hostText).join('');

// Finds the focused button the same way a user would, by the color of its border
export const focusedTitle = () => screen.container
    .queryAll(node => StyleSheet.flatten(node.props.style)?.borderColor === AppStyle.component.textButton.focused.borderColor)
    .map(hostText)
    .join(' and ');

const KEYS = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight', P: 'Enter' };

export const runActions = async (actions) => {
    for (const action of actions) {
        await act(async () => {
            window.dispatchEvent(new window.KeyboardEvent('keydown', { key: KEYS[action] }));
        });
        // Pressing can change what is on the page, which has to be registered before moving again
        await wait(action === 'P' ? MOUNT : 20);
    }
};

export * from '@testing-library/react-native';
export { customRender as render };
