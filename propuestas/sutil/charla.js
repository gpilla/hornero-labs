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

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const head = document.querySelector(".mast .head");
const banner = head.ownerSVGElement;
const wordmark = document.querySelector(".wordmark");
let birdGone = false;
let pointer;

function followPointer() {
  if (!pointer) return;
  const box = banner.getBoundingClientRect();
  const scale = box.width / 2172;
  // Measure from the resting eye so the head can't chase its own movement.
  const dx = pointer.clientX - box.left - 1640 * scale;
  const dy = pointer.clientY - box.top - 150 * scale;
  // The bird faces left. Keep the tilt within the illustrated neck's range.
  const reach = Math.max(40, Math.min(140, -dx));
  const angle = -Math.atan2(dy, reach) * (dy > 0 ? 5 : 9);
  head.style.setProperty("--gaze", Math.max(-7, Math.min(5, angle)) + "deg");
  head.style.setProperty("--attention", "1");
}

function releaseHead() {
  pointer = null;
  head.style.removeProperty("--attention");
}

function trackPointer(event) {
  pointer = event;
  followPointer();
}

function setFollowing(enabled) {
  wordmark.setAttribute("aria-pressed", String(enabled));
  if (enabled) {
    window.addEventListener("pointermove", trackPointer);
    window.addEventListener("pointerdown", trackPointer);
  } else {
    window.removeEventListener("pointermove", trackPointer);
    window.removeEventListener("pointerdown", trackPointer);
    releaseHead();
  }
}

function updateFollowControl() {
  wordmark.disabled = reducedMotion.matches || birdGone;
  setFollowing(false);
}

wordmark.addEventListener("click", (event) => {
  if (event.detail > 1) return;
  const enabled = wordmark.getAttribute("aria-pressed") !== "true";
  setFollowing(enabled);
  head.querySelector(".blink").animate(
    [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
    { duration: 240, easing: "ease-in-out" }
  );
  if (enabled && event.detail) trackPointer(event);
});
reducedMotion.addEventListener("change", updateFollowControl);
updateFollowControl();
window.addEventListener("scroll", followPointer, { passive: true });
window.addEventListener("resize", followPointer);
document.documentElement.addEventListener("pointerleave", (event) => {
  if (event.pointerType !== "touch") releaseHead();
});
window.addEventListener("blur", releaseHead);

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
  song.src = "../../" + call.src;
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

const find = selector => document.querySelector(selector);
const panel = find("#charla");
const field = find("#respuesta input");
const message = find(".mensaje");
const trigger = find(".talk");
const record = find("#registro");
let lastTrigger, pending, turns = 0;
function gesture() {
  closeBeak();
  if (reducedMotion.matches || panel.hidden) return;
  head.style.setProperty("--attention", "1");
  head.style.setProperty("--gaze", "1deg");
  const start = performance.now();
  function move(now) {
    const t = now - start;
    if (t > 620 || panel.hidden) return closeBeak();
    const open = .49 * Math.abs(Math.sin(t / 68)) * Math.sin(t * Math.PI / 620);
    singing.setAttribute("visibility", open > .04 ? "visible" : "hidden");
    mandible.setAttribute("transform", `rotate(${-17 * open} 1606 161)`);
    gape.setAttribute("d", `M1553 143Q1581 151 1606 161L1547 ${145 + 17 * open}Q1561 ${145 + 8 * open} 1553 143Z`);
    beakFrame = requestAnimationFrame(move);
  }
  beakFrame = requestAnimationFrame(move);
}
function toggle(open, source) {
  setMenu(false);
  panel.hidden = !open;
  document.body.classList.toggle("conversando", open);
  trigger.textContent = open ? "Cerrar ×" : "Hablemos";
  trigger.setAttribute("aria-expanded", String(open));
  if (open) {
    lastTrigger = source;
    song.pause();
    songButton.hidden = true;
    setFollowing(false);
    wordmark.disabled = true;
    window.scrollTo(0, 0);
    field.focus({preventScroll:true});
    gesture();
  } else {
    closeBeak();
    releaseHead();
    updateFollowControl();
    songButton.hidden = false;
    lastTrigger?.focus({preventScroll:true});
  }
}
document.querySelectorAll("[data-chat]").forEach(link => {
  link.onclick = e => {
    e.preventDefault();
    toggle(link !== trigger || panel.hidden, link);
  };
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !panel.hidden && !record.open) toggle(false);
});
field.oninput = () => {
  if (!reducedMotion.matches) {
    head.style.setProperty("--attention","1");
    head.style.setProperty("--gaze",field.value ? "-4deg" : "0deg");
  }
};
function logLine(who, text) {
  const line = document.createElement("p");
  const label = document.createElement("b");
  label.textContent = who;
  line.append(label, text);
  find("#registro div").append(line);
}
logLine("Hornero Labs", message.textContent);
function answer(q) {
  if (/precio|cu[aá]nto|costo|presupuesto/i.test(q)) return "¿Qué necesitás cotizar?";
  if (/whatsapp|mensaj|consult/i.test(q)) return "¿Qué te preguntan más seguido?";
  if (/excel|planilla/i.test(q)) return "¿Qué cargás en la planilla?";
  if (/pedido|venta/i.test(q)) return "¿Cómo recibís los pedidos?";
  if (/integr|conect/i.test(q)) return "¿Qué sistemas querés conectar?";
  if (/automat/i.test(q)) return "¿Qué tarea repetís todos los días?";
  if (/hacen|servicios/i.test(q)) return "Desarrollamos software a medida para pymes.";
  if (/^hola[!. ]*$/i.test(q)) return "¡Hola! ¿Qué tenés en mente?";
  return ["¿Cómo lo resolvés hoy?", "¿Qué parte te lleva más tiempo?", "¿Me contás un ejemplo?"][turns % 3];
}
find("#respuesta").onsubmit = e => {
  e.preventDefault();
  const text = field.value.trim();
  if (!text || pending) return;
  logLine("Vos",text);
  field.value = "";
  field.focus({preventScroll:true});
  message.textContent = "…";
  find("#respuesta button").disabled = true;
  pending = setTimeout(() => {
    const reply = answer(text);
    message.textContent = reply;
    message.classList.toggle("larga",reply.length > 34);
    logLine("Hornero Labs",reply);
    find("#ver").hidden = false;
    find("#respuesta button").disabled = false;
    pending = null;
    turns++;
    gesture();
  },650);
};
find("#ver").onclick = () => {record.showModal();record.scrollTop=record.scrollHeight;};
find("#volver").onclick = () => record.close();
