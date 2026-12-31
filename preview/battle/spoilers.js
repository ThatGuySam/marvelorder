// Midnight in Tulsa, three calendar months after December 31, 2026.
// This is one site-wide cutoff, independent of when a reader first visits.
const cutoff = Date.parse("2027-03-31T00:00:00-05:00");
const key = "marvelorder.battleworld.doomsday.show";
export const retired = () => Date.now() >= cutoff;

export function remembered() {
    try {
        return localStorage.getItem(key) === "1";
    } catch {
        return false;
    }
}

export function remember(show) {
    try {
        if (show) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
    } catch {
        // In a restricted frame the in-memory choice still works.
    }
}
