function createHorneroChat(url, openPanel) {
  const find = (selector) => document.querySelector(selector);
  const panel = find("#charla");
  const field = find("#respuesta input");
  const message = find("#texto");
  const trigger = find(".talk");
  const record = find("#registro");
  const fallback = find("#alternativo");
  let restoreTracking = false;
  let firstGreeting = true;
  trigger.setAttribute("aria-expanded", "false");
  function gesture() {
    closeBeak();
    if (reducedMotion.matches || panel.hidden) return;
    head.style.setProperty("--attention", "1");
    head.style.setProperty("--gaze", "1deg");
    const start = performance.now();
    function move(now) {
      const t = now - start;
      if (t > 620 || panel.hidden || reducedMotion.matches) return closeBeak();
      setBeak(0.49 * Math.abs(Math.sin(t / 68)) * Math.sin((t * Math.PI) / 620));
      beakFrame = requestAnimationFrame(move);
    }
    beakFrame = requestAnimationFrame(move);
  }
  function toggle(source) {
    if (!panel.hidden && source === trigger) return close();
    if (panel.hidden) {
      restoreTracking = wordmark.getAttribute("aria-pressed") === "true";
      panel.hidden = false;
      prepareChatBird();
      document.body.classList.add("conversando");
      trigger.textContent = "Cerrar ×";
      trigger.setAttribute("aria-expanded", "true");
      connect();
      if (firstGreeting) {
        firstGreeting = false;
        writeReply(message.textContent, 170);
      }
      gesture();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    field.focus({ preventScroll: true });
  }
  function close() {
    if (panel.hidden) return;
    finishWriting();
    panel.hidden = true;
    chat?.pause();
    closeBeak();
    document.body.classList.remove("conversando");
    trigger.textContent = "Hablemos";
    trigger.setAttribute("aria-expanded", "false");
    songButton.hidden = false;
    updateFollowControl();
    if (restoreTracking && !wordmark.disabled) setFollowing(true);
    if (panel.contains(document.activeElement)) trigger.focus({ preventScroll: true });
  }
  fallback.onclick = () => {
    close();
    openPanel();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !record.open && !e.isComposing) close();
  });
  field.oninput = () => {
    if (!reducedMotion.matches) {
      head.style.setProperty("--attention", "1");
      head.style.setProperty("--gaze", field.value ? "-4deg" : "0deg");
    }
  };
  function logLine(who, text) {
    const line = document.createElement("p");
    const label = document.createElement("b");
    label.textContent = who;
    line.append(label, text);
    find("#registro div").append(line);
  }
  const statusText = find("#estado"),
    sendButton = find("#respuesta button");

  let chat,
    connected = false,
    sending = false;
  let writing = [];
  function finishWriting() {
    for (const animation of writing) animation.cancel();
    writing = [];
  }
  message.addEventListener("pointerdown", finishWriting);
  message.addEventListener("scroll", finishWriting);
  message.addEventListener("keydown", finishWriting);
  reducedMotion.addEventListener("change", finishWriting);
  document.addEventListener("visibilitychange", finishWriting);

  function writeReply(text, delay = 0) {
    // Lay out the whole reply once so neither the size nor the line breaks jump.
    const words = text.match(/\s*\S+\s*/gu) || [];
    const fragment = document.createDocumentFragment();
    const groups = [];
    let elapsed = 0;
    for (let i = 0; i < words.length;) {
      const count = i < 10 ? 1 : Math.ceil((words.length - 10) / 30);
      const chunk = words.slice(i, i + count).join("");
      const span = document.createElement("span");
      span.textContent = chunk;
      fragment.append(span);
      groups.push({ span, at: elapsed });
      const pause = /[.!?…]\s*$|\n\s*$/u.test(chunk) ? 170 : /[,;:]\s*$/u.test(chunk) ? 90 : 0;
      elapsed += 90 + Math.min(80, chunk.trim().length * 10) + pause;
      i += count;
    }
    message.replaceChildren(fragment);
    fitMessage();
    if (reducedMotion.matches || document.hidden || panel.hidden || record.open) return;
    const pace = Math.min(1, 4200 / elapsed);
    writing = groups.map(({ span, at }) =>
      span.animate([{ opacity: 0 }, { opacity: 1 }], {
        delay: delay + at * pace,
        duration: 190,
        easing: "ease-out",
        fill: "backwards",
      }),
    );
  }
  function show(text, animate = false) {
    if (message.textContent === text) return;
    finishWriting();
    message.scrollTop = 0;
    if (animate) {
      writeReply(text);
      gesture();
    } else {
      message.textContent = text;
      fitMessage();
    }
  }
  function overflows() {
    return message.scrollHeight > message.clientHeight + 1;
  }
  function fitMessage() {
    if (panel.hidden) return;
    const bubble = message.parentElement;
    message.style.removeProperty("--ajuste");
    bubble.classList.remove("larga");
    if (overflows()) {
      bubble.classList.add("larga");
      // Keep the largest size that fits, respecting the reader's minimum in CSS.
      let high = Math.floor(parseFloat(getComputedStyle(message).fontSize));
      message.style.setProperty("--ajuste", "0px");
      let low = parseFloat(getComputedStyle(message).fontSize);
      if (!overflows()) {
        while (low < high) {
          const size = Math.ceil((low + high) / 2);
          message.style.setProperty("--ajuste", size + "px");
          if (overflows()) high = size - 1;
          else low = size;
        }
      }
      message.style.setProperty("--ajuste", low + "px");
    }
    indicateOverflow();
  }
  function indicateOverflow() {
    if (!find("#ver").hidden)
      find("#ver").textContent =
        overflows() ? "Leer todo ↗" : "Ver charla";
  }
  let lastWidth;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === lastWidth) return;
    lastWidth = width;
    fitMessage();
  }).observe(panel);
  function render({ messages, human, closed, thinking }) {
    const last = messages.at(-1);
    find("#registro div").replaceChildren();
    for (const item of messages) logLine(item.own ? "Vos" : "Hornero Labs", item.text);
    find("#ver").hidden = !last;
    const options = find("#opciones");
    options.replaceChildren();
    if (last && !last.own) {
      const replies = [];
      for (let i = messages.length - 1; i >= 0 && !messages[i].own; i--)
        replies.unshift(messages[i].text);
      show(replies.join("\n\n"), !human);
      last.options.forEach((label, index) => {
        const button = document.createElement("button");
        button.textContent = label;
        button.onclick = () => send(() => chat.choose(last.id, index), false);
        options.append(button);
      });
    } else if (last) {
      show(
        closed
          ? "Conversación resuelta."
          : human
            ? "El equipo va a continuar la charla."
            : thinking
              ? "…"
              : "Mensaje recibido.",
      );
    } else show("¿En qué te podemos ayudar?");
    statusText.textContent = closed
      ? "Conversación resuelta"
      : human
        ? "Atiende el equipo"
        : thinking
          ? "Escribiendo…"
          : "Chat real · convers.ar";
    indicateOverflow();
  }

  function unavailable() {
    chat?.destroy();
    chat = undefined;
    connected = false;
    sendButton.disabled = true;
    fallback.hidden = false;
    statusText.textContent = "Sin conexión";
  }
  function connect() {
    if (chat) {
      chat.resume();
      return;
    }
    fallback.hidden = true;
    sendButton.disabled = true;
    statusText.textContent = "Conectando con convers.ar…";
    function start() {
      if (panel.hidden) return;
      if (!window.Convers) return unavailable();
      try {
        chat = Convers.create({
          widget: url.pathname.split("/").pop(),
          permit: url.searchParams.get("permit"),
        });
        chat.on("ready", () => {
          connected = true;
          sendButton.disabled = false;
          statusText.textContent = "Chat real · convers.ar";
        });
        chat.on("state", render);
        chat.on("error", ({ message, ended }) => {
          if (ended) unavailable();
          else statusText.textContent = message;
        });
      } catch {
        unavailable();
      }
    }
    if (window.Convers) return start();
    if (find("#convers-sdk")) return;
    const sdk = document.createElement("script");
    sdk.id = "convers-sdk";
    sdk.src = new URL("/convers.js", url).href;
    sdk.onload = () => {
      sdk.remove();
      start();
    };
    sdk.onerror = () => {
      sdk.remove();
      unavailable();
    };
    document.head.append(sdk);
  }
  async function send(action, clear) {
    if (!connected || sending) return;
    sending = true;
    sendButton.disabled = true;
    const original = field.value;
    statusText.textContent = "Enviando…";
    try {
      await action();
      if (clear && original === field.value) field.value = "";
    } catch (error) {
      if (connected) statusText.textContent = error.message;
    } finally {
      sending = false;
      sendButton.disabled = !connected;
    }
  }
  find("#respuesta").onsubmit = (e) => {
    e.preventDefault();
    const text = field.value.trim();
    if (text) send(() => chat.send(text), true);
  };
  find("#ver").onclick = () => {
    finishWriting();
    record.showModal();
    record.scrollTop = record.scrollHeight;
  };
  find("#volver").onclick = () => record.close();

  return { toggle, close };
}
