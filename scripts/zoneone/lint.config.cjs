// ZONE ONE's own lint: the static check for public/zoneone/js (plain browser modules, no TypeScript, no build).
//
// From the repo root (ESLint only lints files under the folder it is run in):
//   eslint --no-config-lookup -c scripts/zoneone/lint.config.cjs public/zoneone/js
//
// smoke.cjs runs it first when an `eslint` (9 or newer) is installed, and fails on an error.
//
// Why its own file: the monorepo's eslint.config.mjs lints .js as node code (node globals, ES2020), which this
// game is not, so public/zoneone is ignored there. This config has no plugins and no dependencies (core rules
// only), so it runs with any ESLint 9+, the globally installed one included.
//
// It exists to catch what nothing else will in untyped code: a misspelt name, an assignment to a const or an
// import, a duplicate key, unreachable code. It has no opinion on style.
//
// A browser API it doesn't know (`'Foo' is not defined`): put `/* global Foo */` at the top of YOUR file.
// Don't add to the list below from a feature branch (a shared file); the merger collects them.
// Not here on purpose: the window properties that hide typos (name, status, event, top, parent, origin,
// length, closed) and alert / confirm / prompt.
const BROWSER = [
  // the page
  'window', 'self', 'document', 'location', 'history', 'navigator', 'screen', 'visualViewport', 'performance', 'console',
  'innerWidth', 'innerHeight', 'outerWidth', 'outerHeight', 'devicePixelRatio', 'scrollX', 'scrollY', 'isSecureContext',
  'addEventListener', 'removeEventListener', 'dispatchEvent', 'matchMedia', 'getComputedStyle', 'reportError',
  // time
  'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask',
  // storage + network
  'localStorage', 'sessionStorage', 'indexedDB', 'IDBKeyRange', 'caches',
  'fetch', 'Request', 'Response', 'Headers', 'FormData', 'URL', 'URLSearchParams', 'WebSocket', 'EventSource',
  'AbortController', 'AbortSignal', 'Blob', 'File', 'FileReader', 'TextEncoder', 'TextDecoder', 'atob', 'btoa',
  'crypto', 'structuredClone', 'BroadcastChannel', 'MessageChannel', 'Worker', 'WebAssembly',
  // events + input
  'Event', 'EventTarget', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'WheelEvent', 'TouchEvent',
  'Gamepad', 'GamepadEvent',
  // DOM
  'Node', 'Element', 'HTMLElement', 'HTMLCanvasElement', 'HTMLImageElement', 'HTMLVideoElement', 'HTMLAudioElement',
  'HTMLInputElement', 'DocumentFragment', 'DOMParser', 'DOMRect', 'DOMMatrix', 'DOMPoint', 'CSS', 'CSSStyleSheet', 'FontFace',
  'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'PerformanceObserver',
  // pictures
  'Image', 'ImageData', 'ImageBitmap', 'createImageBitmap', 'OffscreenCanvas', 'Path2D', 'CanvasRenderingContext2D',
  'WebGLRenderingContext', 'WebGL2RenderingContext', 'VideoFrame',
  // sound
  'Audio', 'AudioContext', 'OfflineAudioContext', 'AudioBuffer', 'AudioWorkletNode', 'MediaStream', 'MediaRecorder',
  'speechSynthesis', 'SpeechSynthesisUtterance',
];

// eslint:recommended's rules, spelt out so this file needs no package
const ERRORS = [
  'constructor-super', 'for-direction', 'getter-return', 'no-async-promise-executor', 'no-case-declarations',
  'no-class-assign', 'no-compare-neg-zero', 'no-cond-assign', 'no-const-assign', 'no-constant-binary-expression',
  'no-constant-condition', 'no-control-regex', 'no-debugger', 'no-delete-var', 'no-dupe-args', 'no-dupe-class-members',
  'no-dupe-else-if', 'no-dupe-keys', 'no-duplicate-case', 'no-empty', 'no-empty-character-class', 'no-empty-pattern',
  'no-empty-static-block', 'no-ex-assign', 'no-extra-boolean-cast', 'no-fallthrough', 'no-func-assign',
  'no-global-assign', 'no-import-assign', 'no-invalid-regexp', 'no-irregular-whitespace', 'no-loss-of-precision',
  'no-misleading-character-class', 'no-new-native-nonconstructor', 'no-nonoctal-decimal-escape', 'no-obj-calls',
  'no-octal', 'no-prototype-builtins', 'no-redeclare', 'no-regex-spaces', 'no-self-assign', 'no-setter-return',
  'no-shadow-restricted-names', 'no-sparse-arrays', 'no-this-before-super', 'no-undef', 'no-unexpected-multiline',
  'no-unreachable', 'no-unsafe-finally', 'no-unsafe-negation', 'no-unsafe-optional-chaining', 'no-unused-labels',
  'no-unused-private-class-members', 'no-useless-backreference', 'no-useless-catch', 'no-useless-escape', 'no-with',
  'require-yield', 'use-isnan', 'valid-typeof',
];

module.exports = [
  { ignores: ['**/vendor/**'] },   // three.js, as shipped
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: Object.fromEntries(BROWSER.map((g) => [g, 'readonly'])),
    },
    rules: {
      ...Object.fromEntries(ERRORS.map((r) => [r, 'error'])),
      // a warning, not a failure: hooks are handed arguments they don't all use
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
    },
  },
];
