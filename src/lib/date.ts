/**
 * A date as a person writes it: "11 August 2026". The machine-readable value
 * stays in <time datetime>. UTC, because content dates are calendar days with
 * no time zone, and a build on a machine west of Greenwich would otherwise
 * print the day before.
 */
const long = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const longDate = (d: Date | string): string => long.format(new Date(d));
