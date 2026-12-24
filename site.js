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
  const chatUrl = new URL(dialog.querySelector("a").href);
  chatUrl.searchParams.set("layout", "panel");
  chatUrl.searchParams.set("permit", permit);
  const loading = dialog.querySelector(".chat-loading");
  for (const link of document.querySelectorAll("[data-chat]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setMenu(false);
      dialog.showModal();
      if (!frame.hasAttribute("src")) {
        loading.hidden = false;
        frame.addEventListener("load", () => { loading.hidden = true; }, { once: true });
        frame.src = chatUrl.href;
      }
    });
  }
  window.addEventListener("message", (event) => {
    if (event.origin === chatUrl.origin && event.source === frame.contentWindow &&
        event.data === "convers:close" && dialog.open) dialog.close();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tagline = document.querySelector(".brand .label");
const region = tagline.querySelector(".region > span");
let rewriteTimer;
let firstTap = null;
tagline.addEventListener("click", (event) => {
  // Mobile browsers don't consistently dispatch dblclick for two taps.
  if (firstTap === null || event.timeStamp - firstTap > 450) {
    firstTap = event.timeStamp;
    return;
  }
  firstTap = null;
  const river = tagline.classList.toggle("river");
  const word = river ? "riverplatense" : "rioplatense";
  clearTimeout(rewriteTimer);
  tagline.setAttribute("aria-label", "Tecnología " + word);
  if (reducedMotion.matches) {
    region.textContent = word;
    return;
  }

  const previous = region.textContent;
  let length = previous.length;
  function rewrite() {
    length--;
    region.textContent = length > 0
      ? previous.slice(0, length)
      : word.slice(0, -length);
    if (-length < word.length)
      rewriteTimer = setTimeout(rewrite, length > 0 ? 24 : 44);
  }
  rewrite();
});

const songButton = document.querySelector(".song");
const song = document.querySelector(".mast audio");
// RMS of each MP3 in 20 ms windows, scaled from -48…-20 dB to 0…9.
const calls = [
  {
    src: "canto-hornero.mp3",
    envelope: "7630034685101459831046783003678610377971027897101788960007899710047899600069999831049999520579883105888522687730467841566730466630566520576402565204652026530255311542024400244002320032001210021000100000000000000000000000",
  },
  {
    src: "canto-hornero-2.mp3",
    envelope: "000001466730000046888721000689997220006998851107999831006999962007999841107999731069998410199996300699985100499985200699964202787520036762331355500002232000000000000000",
  },
  {
    src: "canto-hornero-3.mp3",
    envelope: "000489984320000000000",
  },
  {
    src: "canto-hornero-4.mp3",
    envelope: "0000035651000000788862000299998420089999521029999631079998320799973102899831059998310199995201999842048999422289973104998530488642379752046875227764206874234774104664101365101235303134200125411324420222420021441011331011020002112000111100000000000000",
  },
];
const singing = document.querySelector("#singing");
const mandible = document.querySelector("#mandible");
const gape = document.querySelector("#gape");
let beakFrame;
let nextCall = 0;

function closeBeak() {
  cancelAnimationFrame(beakFrame);
  singing.setAttribute("visibility", "hidden");
}

function animateBeak(envelope) {
  if (song.paused || reducedMotion.matches) return closeBeak();
  // Follow the playback clock so buffering never shifts the animation.
  const position = song.currentTime * 50;
  const i = Math.floor(position);
  const from = Number(envelope[i] || 0);
  const to = Number(envelope[i + 1] || 0);
  const open = (from + (to - from) * (position - i)) / 9;
  singing.setAttribute("visibility", open > 0.04 ? "visible" : "hidden");
  mandible.setAttribute("transform", `rotate(${-17 * open} 1606 161)`);
  gape.setAttribute("d", `M1553 143Q1581 151 1606 161L1547 ${145 + 17 * open}Q1561 ${145 + 8 * open} 1553 143Z`);
  beakFrame = requestAnimationFrame(() => animateBeak(envelope));
}

song.addEventListener("pause", closeBeak);
song.addEventListener("ended", closeBeak);
song.addEventListener("error", closeBeak);
songButton.addEventListener("click", async () => {
  if (!song.paused) return;
  const call = calls[nextCall];
  song.src = call.src;
  try {
    await song.play();
    animateBeak(call.envelope);
    nextCall = (nextCall + 1) % calls.length;
    songButton.removeAttribute("title");
  } catch (error) {
    if (error.name !== "AbortError")
      songButton.title = "No se pudo reproducir el canto. Reintentar";
  }
});
songButton.hidden = false;
