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
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const inlinePanel = document.querySelector("#charla");
let inlineChat;
const dialog = document.querySelector("dialog:not(#registro)");
const frame = dialog.querySelector("iframe");
if (permit && dialog.showModal) {
  const chatUrl = new URL(dialog.querySelector("a").href);
  chatUrl.searchParams.set("layout", "panel");
  chatUrl.searchParams.set("permit", permit);
  const loading = dialog.querySelector(".chat-loading");
  function openPanel() {
    dialog.showModal();
    if (frame.hasAttribute("src")) return;
    loading.hidden = false;
    frame.addEventListener("load", () => { loading.hidden = true; }, { once: true });
    frame.src = chatUrl.href;
  }
  // The installation permit above is specific to the current origin.
  if (typeof createHorneroChat === "function") {
    inlineChat = createHorneroChat(chatUrl, openPanel);
  }
  for (const link of document.querySelectorAll("[data-chat]")) {
    if (inlineChat) link.setAttribute("aria-controls", inlinePanel.id);
    else link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setMenu(false);
      if (inlineChat) inlineChat.toggle(link);
      else openPanel();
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

const head = document.querySelector(".mast .head");
const banner = head.ownerSVGElement;
const wordmark = document.querySelector(".wordmark");
let birdState = "perched";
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
  wordmark.disabled = !inlinePanel.hidden || reducedMotion.matches || birdState !== "perched";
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

function setBeak(open) {
  singing.setAttribute("visibility", open > 0.04 ? "visible" : "hidden");
  mandible.setAttribute("transform", `rotate(${-17 * open} 1606 161)`);
  gape.setAttribute("d", `M1553 143Q1581 151 1606 161L1547 ${145 + 17 * open}Q1561 ${145 + 8 * open} 1553 143Z`);
}

function animateBeak(envelope) {
  if (song.paused || reducedMotion.matches) return closeBeak();
  // Follow the playback clock so buffering never shifts the animation.
  const position = song.currentTime * 50;
  const i = Math.floor(position);
  const from = Number(envelope[i] || 0);
  const to = Number(envelope[i + 1] || 0);
  const open = (from + (to - from) * (position - i)) / 9;
  setBeak(open);
  beakFrame = requestAnimationFrame(() => animateBeak(envelope));
}

song.addEventListener("pause", closeBeak);
song.addEventListener("ended", closeBeak);
song.addEventListener("error", closeBeak);
// The brief third call greets the visitor without advancing the click rotation.
const greeting = calls[2];
async function sing(call, advance = true) {
  if (!song.paused) return;
  if (song.getAttribute("src") !== call.src) song.src = call.src;
  try {
    await song.play();
    animateBeak(call.envelope);
    if (advance) nextCall = (nextCall + 1) % calls.length;
    songButton.removeAttribute("title");
  } catch (error) {
    if (error.name !== "AbortError")
      songButton.title = "No se pudo reproducir el canto. Reintentar";
  }
}
songButton.addEventListener("click", () => sing(calls[nextCall]));
songButton.hidden = false;

// Eye coordinates in the nine drawings, with the pitch of each pose corrected
// so the head follows one continuous arc as the wings fold and extend.
const poses = [
  [99, 213, 13], [522, 174, 7], [936, 162, 5],
  [97, 627, 14], [509, 626, 15], [926, 625, 24],
  [99, 993, 22], [510, 992, 22], [928, 994, 23],
];
const wingBeat = [3, 4, 5, 6, 7, 8, 5, 4];
const sheet = document.querySelector("#flight-sheet");

const branch = document.querySelector(".branch");
const cover = document.querySelector(".mast img");
const mast = cover.closest(".mast");
const header = document.querySelector("header");
const bird = document.querySelector("#flight");
const perched = document.querySelector("#perched");
const body = document.querySelector("#launch-body");
const launchTail = body.querySelector("use");
const flying = document.querySelector("#airborne");
const cell = document.querySelector("#flight-cell");
const moving = banner.querySelector(".moving");
// Keep both bitmaps resident. Swapping the cover URL at touchdown can
// briefly show the empty branch between the flight and the idle animation.
const emptyBranch = new Image();
emptyBranch.className = "empty-branch";
emptyBranch.alt = "";
cover.after(emptyBranch);
const departureDelay = 10_000;
let hiddenSince;
let readyToLeave = false;
let flightFrame;
let lastPose;
let sheetReady = false;
let sheetFailed = false;

function prepareFlight() {
  if (emptyBranch.src) return;
  emptyBranch.src = "rama.webp";
  sheet.setAttribute("href", "vuelo.webp");
}

function settle(away) {
  cancelAnimationFrame(flightFrame);
  birdState = away ? "away" : "perched";
  bird.setAttribute("visibility", "hidden");
  mast.classList.remove("in-flight");
  emptyBranch.style.opacity = away ? "1" : "0";
  moving.style.display = away ? "none" : "";
  branch.hidden = !away;
  songButton.hidden = away || !inlinePanel.hidden;
  updateFollowControl();
  if (away && teroRequested && teroRenderer) arriveTero();
  else if (!away && inlinePanel.hidden) {
    sing(greeting, false);
    checkDeparture();
  }
}

function bendLegs(dip) {
  perched.style.display = "";
  flying.style.display = "none";
  body.setAttribute("transform", `translate(${-14*dip} ${30*dip}) rotate(${-10*dip} 1770 450)`);
}

function drawPose(pose, x, y, angle, scale, drawings = poses) {
  const [eyeX, eyeY, pitch] = drawings[pose];
  if (lastPose !== pose) {
    perched.style.display = "none";
    flying.style.display = "";
    cell.setAttribute("x", (pose % 3) * 418);
    cell.setAttribute("y", Math.floor(pose / 3) * 418);
    lastPose = pose;
  }
  flying.setAttribute("transform", `translate(${x} ${y}) rotate(${pitch + angle}) scale(${scale}) translate(${-eyeX} ${-eyeY})`);
}

function takeOff(elapsed, climb) {
  if (elapsed < 145) {
    bendLegs(0.5 - 0.5 * Math.cos(Math.PI * elapsed / 145));
    return;
  }
  const ms = elapsed - 145;
  const pose = ms < 48 ? 0 : ms < 92 ? 1 : ms < 130 ? 2 :
    wingBeat[Math.floor((ms - 130) / 27) % wingBeat.length];
  const t = ms / 715;
  const x = 1583 - 840 * t * (0.62 + 0.38 * t);
  const y = 205 - climb * t * (0.69 + 0.31 * t) + Math.min(1, ms / 110) * 9 * Math.sin((ms - 130) / 34);
  drawPose(pose, x, y, 7 * t, 2.12 - 0.86 * t);
}

const approachTime = 550;
const settleTime = 215;
function land(elapsed, climb) {
  const remaining = approachTime - elapsed;
  if (remaining > 0) {
    // Complete the upstroke before lowering the feet and folding the wings.
    const u = remaining / approachTime;
    const brake = Math.min(1, remaining / 250);
    const pose = remaining < 40 ? 0 : remaining < 82 ? 1 : remaining < 134 ? 2 :
      wingBeat[Math.floor(elapsed / 26) % wingBeat.length];
    const x = 1604 + 887 * u * (0.24 + 0.76 * u);
    const y = 176 - climb * u * (0.58 + 0.42 * u) + 7 * brake * Math.sin(elapsed / 33);
    const fold = Math.max(0, 1 - remaining / 40);
    drawPose(pose, x, y, -34 * brake * brake - 7 * fold, 2.1 - 0.83 * u);
    return;
  }
  const t = -remaining / settleTime;
  // Plant the claws, compress briefly, then transfer to the aligned resting art.
  bendLegs((0.63 + 4.1 * t) * (1 - t) ** 3);
  // Follow the opening angle of the tail through the last wing fold.
  const tuck = (1 - t) ** 3;
  launchTail.setAttribute("transform",
    `translate(1900 455) rotate(${-14 * tuck}) scale(${1 - 0.15 * tuck}) translate(-1900 -455)`);
  // Only fade the background. Fading the perched bird too reveals the sky.
  const fade = Math.max(0, (t - 0.46) / 0.54);
  emptyBranch.style.opacity = 1 - fade * fade * (3 - 2 * fade);
}

function startFlight(returning, animate = true, fromTero = false) {
  birdState = returning ? "returning" : "leaving";
  hiddenSince = undefined;
  readyToLeave = false;
  updateFollowControl();
  song.pause();
  branch.hidden = songButton.hidden = true;
  moving.style.display = "none";
  emptyBranch.style.opacity = "1";
  if (!animate || reducedMotion.matches || !sheetReady) {
    if (fromTero) return finishReturn();
    return settle(!returning);
  }

  mast.classList.add("in-flight");
  bird.setAttribute("visibility", "visible");
  lastPose = -1;
  launchTail.removeAttribute("transform");
  const climb = Math.max(830, 590 + cover.getBoundingClientRect().top * 2172 / cover.width);
  const start = performance.now();
  function frame(now) {
    const elapsed = Math.max(0, now - start);
    if (elapsed >= (returning ? approachTime + settleTime : 860) || reducedMotion.matches) {
      if (fromTero) return finishReturn();
      settle(!returning);
      return;
    }
    if (fromTero) {
      turnShore(Math.max(0, 1 - elapsed / approachTime));
      rewriteNames(false, elapsed / (approachTime + settleTime));
    }
    if (returning) land(elapsed, climb);
    else takeOff(elapsed, climb);
    flightFrame = requestAnimationFrame(frame);
  }
  frame(start);
}

// Use the same flight aperture and coordinate system for both birds.
const teroLink = document.querySelector("#show-tero");
const headingName = wordmark.querySelector(".bird-name");
const linkName = teroLink.querySelector(".bird-name");
const partnerUrl = teroLink.href;

// Drive both names from the flight clock, including on interrupted flights.
function rewriteNames(showTero, progress) {
  const title = showTero ? "Tero" : "Hornero";
  const partner = showTero ? "Hornero" : "Tero";
  const deleting = progress < .4;
  const fraction = deleting ? 1 - progress / .4 : Math.min(1, (progress - .4) / .54);
  function type(node, name) {
    const text = name.slice(0, Math.round(name.length * fraction));
    if (node.dataset.name !== name) node.dataset.name = name;
    if (node.textContent !== text) node.textContent = text;
  }
  type(headingName, deleting ? partner : title);
  type(linkName, deleting ? title : partner);
  if (progress >= 1) {
    wordmark.setAttribute("aria-label", showTero ? "Tero Labs" : "Hornero Labs, seguir el cursor");
    teroLink.setAttribute("aria-label", partner + " Labs, llamar al " + partner.toLowerCase());
    teroLink.href = showTero ? "#inicio" : partnerUrl;
  }
}

const lapwing = document.querySelector(".lapwing");
const teroImage = lapwing.querySelector("img");
const teroSheet = document.querySelector("#tero-sheet");
// The first nine cells extend the legs and fold the wings. The last six loop in flight.
const teroPoses = [
  [94, 153, 0], [509, 144, 0], [928, 130, 0],
  [105, 534, 0], [512, 537, 0], [923, 541, 0],
  [101, 918, 0], [513, 918, 0], [925, 916, 0],
  [91, 1443, -6], [489, 1443, -5], [902, 1441, 3],
  [89, 1807, 0], [497, 1806, 0], [905, 1802, 0],
];
let teroRenderer;
let teroLoading;
let teroRequested = false;
let teroSheetReady = false;

function loadTero() {
  if (teroLoading) return teroLoading;
  prepareFlight();
  document.querySelector("#sky-face").setAttribute("href", "rama.webp");
  document.querySelector("#piriapolis").setAttribute("href", "piriapolis.webp");
  teroImage.src = "tero.webp";
  const wings = new Promise(resolve => {
    teroSheet.onload = () => { teroSheetReady = true; resolve(); };
    teroSheet.onerror = () => resolve();
    teroSheet.setAttribute("href", "vuelo-tero.webp");
  });
  // A fast click can beat the deferred loading of the hornero drawings.
  const departure = new Promise(resolve => {
    if (sheetReady || sheetFailed || reducedMotion.matches) return resolve();
    sheet.addEventListener("load", resolve, { once: true });
    sheet.addEventListener("error", resolve, { once: true });
  });
  teroLoading = Promise.all([teroImage.decode(), emptyBranch.decode(), wings, departure]).then(() => {
    teroRenderer = createTeroRenderer(lapwing, reducedMotion);
  });
  return teroLoading;
}

function restoreFlightSheet() {
  teroSheet.setAttribute("display", "none");
  sheet.removeAttribute("display");
}

const turningSky = document.querySelector("#turning-sky");
// Project the two faces around the same vertical axis, swapping at edge-on.
function turnShore(progress) {
  const t = Math.min(1, progress);
  mast.classList.toggle("uruguay", t >= .5);
  mast.classList.toggle("turning", t > 0 && t < 1);
  if (t === 0 || t === 1) {
    turningSky.style.removeProperty("transform");
    return;
  }
  const angle = 180 * (t - .08 * Math.sin(2 * Math.PI * t));
  const face = angle < 90 ? angle : angle - 180;
  turningSky.style.transform = `perspective(1800px) rotateY(${face}deg)`;
}

function perchTero() {
  birdState = "tero";
  bird.setAttribute("visibility", "hidden");
  mast.classList.remove("in-flight");
  restoreFlightSheet();
  lapwing.hidden = false;
  turnShore(1);
  rewriteNames(true, 1);
  teroRenderer.play();
  if (!reducedMotion.matches) {
    lapwing.animate([
      { transform: "scaleY(.94) rotate(-2deg)" },
      { transform: "scaleY(.90) rotate(-3deg)", offset: .24 },
      { transform: "scaleY(1.012)", offset: .76 },
      { transform: "none" }
    ], { duration: 225, easing: "ease-in-out" });
  }
}

function arriveTero() {
  teroRequested = false;
  birdState = "arriving";
  branch.hidden = true;
  if (reducedMotion.matches || !teroSheetReady) return perchTero();
  sheet.setAttribute("display", "none");
  teroSheet.removeAttribute("display");
  mast.classList.add("in-flight");
  bird.setAttribute("visibility", "visible");
  lastPose = -1;
  const start = performance.now();
  function approach(now) {
    const elapsed = Math.max(0, now - start);
    const duration = 760;
    if (elapsed >= duration || reducedMotion.matches) return perchTero();
    const progress = elapsed / duration;
    turnShore(progress);
    rewriteNames(true, progress);
    const u = 1 - progress;
    const flight = Math.min(1, Math.max(0, (u - .30) / .24));
    // Two wingbeats, then nine drawings extending the legs and folding the wings.
    const phase = Math.floor(progress * 16 / .58) % wingBeat.length;
    const pose = progress < .58 ? 6 + wingBeat[phase] :
      Math.min(8, Math.floor((progress - .58) * 9 / .42));
    const x = 1649 + 738 * u * u;
    const y = 149 - 235 * u - 21 * Math.sin(Math.PI * u)
      + flight * 8 * Math.sin(progress * 4 * Math.PI / .58);
    const scale = 1.61 + .06 * flight - .53 * u;
    drawPose(pose, x, y, -2 - 4 * flight, scale, teroPoses);
    flightFrame = requestAnimationFrame(approach);
  }
  approach(start);
}

function finishReturn() {
  turnShore(0);
  rewriteNames(false, 1);
  settle(false);
}

function leaveTero() {
  teroRenderer.stop();
  lapwing.hidden = true;
  birdState = "tero-leaving";
  function bringHorneroBack() {
    restoreFlightSheet();
    startFlight(true, true, true);
  }
  if (reducedMotion.matches || !teroSheetReady) return bringHorneroBack();
  sheet.setAttribute("display", "none");
  teroSheet.removeAttribute("display");
  mast.classList.add("in-flight");
  bird.setAttribute("visibility", "visible");
  lastPose = -1;
  const start = performance.now();
  const climb = Math.max(830, 590 + cover.getBoundingClientRect().top * 2172 / cover.width);
  function depart(now) {
    const elapsed = now - start;
    if (elapsed >= 660 || reducedMotion.matches) return bringHorneroBack();
    // Unfold the wings and lift the feet before accelerating to the left.
    const t = elapsed / 660;
    const pose = elapsed < 180 ? 8 - Math.floor(elapsed / 20) :
      6 + wingBeat[Math.floor((elapsed - 180) / 28) % wingBeat.length];
    const x = 1649 - 870 * t * (.32 + .68 * t);
    const y = 149 - climb * t * (.29 + .71 * t) + 7 * Math.sin(t * 18);
    drawPose(pose, x, y, -2 + 17 * t, 1.61 - .69 * t, teroPoses);
    flightFrame = requestAnimationFrame(depart);
  }
  depart(start);
}

teroLink.addEventListener("click", async event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  event.preventDefault();
  inlineChat?.close();
  if (mast.getBoundingClientRect().top < header.getBoundingClientRect().bottom)
    window.scrollTo({ top: 0, behavior: "instant" });
  if (birdState === "tero") return leaveTero();
  if (teroRequested || ["arriving", "tero-leaving", "returning"].includes(birdState)) return;
  teroRequested = true;
  try {
    await loadTero();
  } catch {
    teroRequested = false;
    if (inlinePanel.hidden) location.assign(teroLink.href);
    return;
  }
  if (!teroRequested || birdState === "leaving") return;
  if (birdState === "away") return arriveTero();
  cancelAnimationFrame(flightFrame);
  startFlight(false, birdState === "perched");
});

branch.addEventListener("click", () => {
  if (birdState !== "away") return;
  song.preload = "auto";
  song.src = greeting.src;
  song.load();
  startFlight(true);
});

// After scrolling away, save the departure for the moment it can be seen.
function checkDeparture() {
  if (!inlinePanel.hidden || birdState !== "perched") return;
  const box = cover.getBoundingClientRect();
  const visible = box.bottom - header.getBoundingClientRect().bottom;
  if (visible <= 0) {
    hiddenSince ??= performance.now();
    prepareFlight();
    return;
  }
  if (hiddenSince !== undefined) {
    readyToLeave ||= performance.now() - hiddenSince >= departureDelay;
    hiddenSince = undefined;
  }
  if (!readyToLeave || visible < box.height * 0.92 || !emptyBranch.naturalWidth) return;
  if (!sheetReady && !sheetFailed && !reducedMotion.matches) return;
  startFlight(false);
}

function prepareChatBird() {
  hiddenSince = undefined;
  readyToLeave = false;
  teroRequested = false;
  song.pause();
  if (birdState !== "perched") {
    teroRenderer?.stop();
    lapwing.hidden = true;
    restoreFlightSheet();
    finishReturn();
  }
  songButton.hidden = true;
  updateFollowControl();
}

// Keep the speaker on the branch until the visitor closes the chat.
function loseAttention() {
  if (!inlinePanel.hidden) return;
  teroRequested = false;
  if (["tero", "arriving", "tero-leaving", "returning"].includes(birdState)) {
    rewriteNames(false, 1);
    turnShore(0);
    teroRenderer?.stop();
    lapwing.hidden = true;
    restoreFlightSheet();
    return settle(true);
  }
  if (birdState === "away") return;
  if (birdState === "leaving" && !document.hidden) return;
  cancelAnimationFrame(flightFrame);
  prepareFlight();
  const visible = cover.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom;
  startFlight(false, birdState === "perched" && visible && !document.hidden && !!emptyBranch.naturalWidth);
}

window.addEventListener("blur", () => {
  // Moving focus into the embedded chat still counts as being on the site.
  if (document.activeElement !== frame || !document.hasFocus()) loseAttention();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) loseAttention();
});
window.addEventListener("pagehide", loseAttention);
// Load after the first paint so even the first focus loss can show the takeoff.
window.addEventListener("load", prepareFlight, { once: true });
sheet.addEventListener("load", () => {
  sheetReady = true;
  checkDeparture();
}, { once: true });
sheet.addEventListener("error", () => {
  sheetFailed = true;
  checkDeparture();
}, { once: true });
emptyBranch.addEventListener("load", checkDeparture, { once: true });
window.addEventListener("scroll", checkDeparture, { passive: true });
window.addEventListener("resize", checkDeparture);
checkDeparture();
