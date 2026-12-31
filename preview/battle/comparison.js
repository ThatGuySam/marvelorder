// Both renders stay visible as a pair if scripts or CSS are disabled.
const pair = document.querySelector("#pair");
const slider = pair.querySelector("input");
const buttons = document.querySelector(".switch");
const choices = buttons.querySelectorAll("button");
function reveal(value) {
    slider.value = value;
    slider.setAttribute(
        "aria-valuetext",
        value + "% dusk, " + (100 - value) + "% daylight"
    );
    pair.style.setProperty("--night", value + "%");
    pair.classList.toggle("only", value === 0 || value === 100);
    for (const choice of choices)
        choice.setAttribute(
            "aria-pressed",
            String(Number(choice.dataset.position) === value)
        );
}
for (const choice of choices)
    choice.onclick = () => reveal(Number(choice.dataset.position));
slider.oninput = () => reveal(slider.valueAsNumber);
slider.hidden = buttons.hidden = false;
reveal(slider.valueAsNumber);
pair.classList.add("enabled");
