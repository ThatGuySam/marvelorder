const key = "marvelorder.watch.v1";
export function titles() {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(items)) throw Error("Invalid list");
    return [...new Set(items.filter((s) => typeof s === "string"))];
}
export function saveTitles(items) {
    localStorage.setItem(key, JSON.stringify([...new Set(items)]));
}
export function addTitles(items) {
    try {
        saveTitles([...titles(), ...items]);
        return true;
    } catch {
        return false;
    }
}
for (const button of document.querySelectorAll("[data-save]")) {
    button.hidden = false;
    button.onclick = () => {
        button.textContent = addTitles(button.dataset.save.split(","))
            ? "✓ Saved"
            : "Storage unavailable";
    };
}
const link = document.querySelector('a[href*="marvelorder/issues/new"]');
if (link) import("./corrections.js").then((m) => m.mountCorrection(link));
