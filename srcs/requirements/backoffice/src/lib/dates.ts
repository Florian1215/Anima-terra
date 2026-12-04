// Dates are handled as local "YYYY-MM-DD" strings, like the API, to avoid any timezone shift.

export function toISODate(date: Date) {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function today() {
    return toISODate(new Date());
}

export function addDays(value: string, days: number) {
    const date = parseISODate(value);
    date.setDate(date.getDate() + days);
    return toISODate(date);
}

/** "mercredi 12 décembre 2026" */
export function formatLongDate(value: string, withYear = true) {
    return parseISODate(value).toLocaleDateString("fr-FR", {weekday: "long", day: "numeric", month: "long", ...(withYear && {year: "numeric"})});
}

/** "12/12/2026" */
export function formatShortDate(value: string) {
    return parseISODate(value).toLocaleDateString("fr-FR");
}

/** "09:00:00" -> "9h00" */
export function formatTime(value: string) {
    const [hours, minutes] = value.split(":");
    return `${Number(hours)}h${minutes}`;
}

export function formatPrice(value: number | string) {
    return Number(value).toLocaleString("fr-FR", {style: "currency", currency: "EUR"});
}

/** The 6 weeks (Monday to Sunday) displayed for the month containing `month` (any day of it). */
export function monthGrid(month: Date) {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Monday = 0
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({length: 42}, (_, i) => {
        const day = new Date(start);
        day.setDate(start.getDate() + i);
        return toISODate(day);
    });
}
