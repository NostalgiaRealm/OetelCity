// What the facade maker keeps between the steps of one bake (a file of its own, because the type files need it while index.mjs is still loading them).
// bs: buildings, roof: { h, id } rasters, regels: style rules, lucht(x, y): colour of the aerial photo, rd: RD coordinates of the local origin
export const stand = { bs: null, roof: null, klaar: null, regels: [], fouten: [], lucht: null, rd: [0, 0] };
