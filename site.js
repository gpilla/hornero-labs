const menu = document.querySelector("#menu");
const nav = document.querySelector("nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.onclick = () => setMenu(!nav.classList.contains("open"));
nav.onclick = () => setMenu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});
const translate = document.querySelector(".lang");
const lang = navigator.language.split("-")[0];
const target = lang === "es" ? "en" : lang;
const name = new Intl.DisplayNames([target], { type: "language" }).of(target);
translate.querySelector("span").textContent = name;
translate.setAttribute("aria-label", "Traducir a " + name);
translate.title = "Traducir con Google a " + name;
const url = new URL(translate.href);
url.searchParams.set("tl", target);
translate.href = url;

// Public installation permits issued by convers.ar for these exact origins.
const permits = {
  "https://hornero-labs.vercel.app":
    "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiZW1iZWQ6dy1hNTJhY2U2ZjBiNWE0NzllYjBmNGYzYzQ2OGEyMDNmZSJ9..ujcoPVT5uwYLhCql.SZ5gJ6nRFX_gOQOtw2IDwMyfXYwCjPa07XRYpyxUfA.u44GfBj_MFgdmE5oaILDXA",
  "https://hornero-labs.com":
    "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiZW1iZWQ6dy1hNTJhY2U2ZjBiNWE0NzllYjBmNGYzYzQ2OGEyMDNmZSJ9..gmchDJRGloRS7B-i.4jXtOQaPAPsfWYFfj8zYI4Y3TQqJoXe0.LdBMrEdS9gH0bpFtj7OTeA",
  "http://localhost:4173":
    "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiZW1iZWQ6dy1hNTJhY2U2ZjBiNWE0NzllYjBmNGYzYzQ2OGEyMDNmZSJ9..pe4U4TJ5oyMt5mVC.VwQqEcoGsy1yXXiybi3odezGjPnI.TaFD4Ik-0xVxXk3Dl_XtYQ",
};
const permit = permits[location.origin];
const dialog = document.querySelector("dialog");
const frame = dialog.querySelector("iframe");
if (permit && dialog.showModal) {
  for (const link of document.querySelectorAll("[data-chat]")) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      setMenu(false);
      if (!frame.hasAttribute("src"))
        frame.src = link.href + "?permit=" + permit;
      dialog.showModal();
    });
  }
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}
