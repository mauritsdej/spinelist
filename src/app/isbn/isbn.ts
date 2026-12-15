/** Controlecijfer van een EAN-13/ISBN-13 op basis van de eerste 12 cijfers. */
function ean13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10;
}

function isValidIsbn10(isbn10: string): boolean {
  if (!/^\d{9}[\dX]$/.test(isbn10)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const digit = isbn10[i] === 'X' ? 10 : Number(isbn10[i]);
    sum += digit * (10 - i);
  }
  return sum % 11 === 0;
}

/** True als `raw` precies 13 cijfers is met prefix 978/979 en een geldig controlecijfer. */
export function isBookEan(raw: string): boolean {
  if (!/^97[89]\d{10}$/.test(raw)) return false;
  return ean13CheckDigit(raw) === Number(raw[12]);
}

/**
 * Accepteert ISBN-10 of ISBN-13, met of zonder streepjes/spaties.
 * Geeft een geldige ISBN-13 terug, of null.
 */
export function normalizeIsbn(input: string): string | null {
  const compact = input.replace(/[\s-]/g, '').toUpperCase();
  if (compact.length === 13) {
    return isBookEan(compact) ? compact : null;
  }
  if (compact.length === 10 && isValidIsbn10(compact)) {
    const first12 = '978' + compact.slice(0, 9);
    return first12 + ean13CheckDigit(first12);
  }
  return null;
}
