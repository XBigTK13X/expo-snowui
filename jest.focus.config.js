// Runs the real contexts and components against a small stub of react-native.
// This makes the timing of focus and navigation easy to control, and does not need the jest-expo preset.
module.exports = {
    rootDir: __dirname,
    testMatch: ['<rootDir>/src/__tests__/focus/*-test.js'],
    testEnvironment: 'node',
    testTimeout: 20000,
    setupFiles: ['<rootDir>/src/__tests__/focus/stub/setup.js'],
    moduleNameMapper: {
        '^react-native$': '<rootDir>/src/__tests__/focus/stub/react-native.js',
        '^(expo-toast|expo-image|expo-secure-store|react-native-uuid)$': '<rootDir>/src/__tests__/focus/stub/expo.js'
    }
}
