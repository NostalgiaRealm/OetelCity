/** Name of a shop for signs and for the search list: a chain by its own name only. Behind it OpenStreetMap often has the first names of the people who run it; those are nobody's business. */
export const winkelnaam = (t) => t.name && t.brand && t.name.toLowerCase().includes(t.brand.toLowerCase()) ? t.brand : t.name ?? t.brand ?? null;
