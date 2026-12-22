// The lists and stories the original homepage linked, read from their source files.
const slug = (file: string) => file.split("/").at(-1)!.replace(".md", "");
const words = (text: string) =>
    text.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
const files = Object.keys(import.meta.glob("../src/pages/en/lists/*.md"));
const stories = import.meta.glob<string>("../src/pages/stories/*.md", {
    eager: true, query: "?raw", import: "default",
});

export const lists = [
    // Labels come from the address because some of these files have a wrong title.
    ...files.map((file) => ({
        slug: slug(file),
        label: words(slug(file)) + " in order",
        url: "https://marvelorder.com/en/lists/" + slug(file) + "/",
    })),
    // The rest of this folder is filter output such as has-any-tags.
    ...Object.entries(stories).map(([file, text]) => ({
        slug: slug(file),
        label: text.match(/^title: *(['"]?)(.+)\1 *$/m)![2],
        url: "https://marvelorder.com/stories/" + slug(file) + "/",
    })).filter(({ label }) => /she-hulk|phase|appearance|d23|wong/i.test(label)),
];
