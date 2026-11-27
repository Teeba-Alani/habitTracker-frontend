// React is loaded by index.html (vendor/react*.js) as the globals React and ReactDOM.
// We write components in plain JavaScript (no JSX, no build step):
//   h('div', { className: 'card' }, 'Hello')   is the same as   <div className="card">Hello</div>
export const React = window.React;
export const ReactDOM = window.ReactDOM;
export const h = React.createElement;
export const { Fragment, useState, useEffect, useCallback, useMemo, useRef } = React;
