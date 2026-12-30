// Small DOM helpers of the map and the HUD.
export const el = (tag, attrs = {}, ...kids) => { const e = Object.assign(document.createElement(tag), attrs); e.append(...kids); return e; };
export const style = (css) => document.head.append(el('style', { textContent: css }));
/** A button that does not keep the keyboard focus after a mouse click (WASD goes on working); with the keyboard the focus stays. */
export const button = (text, title, onclick, attrs = {}) => el('button', { type: 'button', textContent: text, title, ariaLabel: title || text, onclick: (e) => { onclick(e); if (e.detail) e.currentTarget?.blur(); }, ...attrs });
export const metres = (m) => m < 950 ? `${Math.max(0, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',')} km`;
