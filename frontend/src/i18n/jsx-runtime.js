import { jsx as _jsx, jsxs as _jsxs, Fragment } from 'react/jsx-runtime'
import { txProps } from './core'

export { Fragment }
export const jsx = (type, props, key) => _jsx(type, txProps(type, props), key)
export const jsxs = (type, props, key) => _jsxs(type, txProps(type, props), key)
