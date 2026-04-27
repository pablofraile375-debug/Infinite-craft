const EMOJI_CHAIN = [
  "🪨", "💎", "🔮", "✨", "🌟", "☀️", "🌈", "⚡", "🔥", "🌋",
  "🌍", "🪐", "🌌", "🚀", "🛸", "🤖", "🧠", "👁️", "🌀", "🐣",
  "🐥", "🐔", "🦅", "🦄", "🐉", "🧜", "🧝", "🧙", "👑", "🏰",
  "⚔️", "🛡️", "🏆", "🎯", "🎮", "🎲", "🎰", "🎨", "🎬", "🎵",
  "🎤", "🎧", "📚", "🧪", "⚗️", "🧬", "🛰️", "🗿", "🕰️", "🔑",
  "🚪", "🗺️", "🏝️", "🏔️", "🌪️", "🌊", "🐙", "🦈", "🐋", "🪸",
  "🍀", "🌹", "🌳", "🍄", "🍕", "🍔", "🍣", "🍩", "🍪", "☕",
  "🍵", "🥤", "🍉", "🍓", "🍌", "🥑", "🌮", "🍜", "🍦", "🍰",
  "🎁", "💌", "💡", "📱", "💻", "🖥️", "⌨️", "🖱️", "📷", "📺",
  "🕹️", "🔋", "💰", "🪙", "💳", "🧸", "🪄", "💫", "🫧", "🌠"
];

const STORAGE_KEY = "emoji-craft-state-v1";

const boardEl = document.getElementById("board");
const elementsListEl = document.getElementById("elements-list");
const resetButton = document.getElementById("reset-button");
const elementTemplate = document.getElementById("element-template");
const instanceTemplate = document.getElementById("instance-template");

let state = loadState();
let dragInfo = null;

renderElements();
renderInstances();

resetButton.addEventListener("click", () => {
  if (!window.confirm("¿Seguro que quieres borrar todo tu progreso?")) {
    return;
  }

  state = freshState();
  persist();
  renderElements();
  renderInstances();
});

function freshState() {
  return {
    discovered: [EMOJI_CHAIN[0]],
    instances: [
      makeInstance(EMOJI_CHAIN[0], 130, 120),
      makeInstance(EMOJI_CHAIN[0], 220, 170)
    ]
  };
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return freshState();
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.discovered) || !Array.isArray(parsed.instances)) {
      return freshState();
    }
    return parsed;
  } catch {
    return freshState();
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function makeInstance(emoji, x, y) {
  return {
    id: crypto.randomUUID(),
    emoji,
    x,
    y
  };
}

function renderElements() {
  elementsListEl.innerHTML = "";

  state.discovered.forEach((emoji) => {
    const button = elementTemplate.content.firstElementChild.cloneNode(true);
    button.textContent = emoji;
    button.title = `Crear ${emoji}`;
    button.addEventListener("click", () => spawnElement(emoji));
    elementsListEl.appendChild(button);
  });
}

function spawnElement(emoji) {
  const rect = boardEl.getBoundingClientRect();
  const x = Math.max(8, rect.width / 2 + (Math.random() * 90 - 45));
  const y = Math.max(8, rect.height / 2 + (Math.random() * 90 - 45));

  state.instances.push(makeInstance(emoji, x, y));
  persist();
  renderInstances();
}

function renderInstances() {
  boardEl.innerHTML = "";

  state.instances.forEach((item) => {
    const node = instanceTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.id = item.id;
    node.textContent = item.emoji;
    node.style.left = `${item.x}px`;
    node.style.top = `${item.y}px`;

    node.addEventListener("pointerdown", (event) => {
      node.setPointerCapture(event.pointerId);
      dragInfo = {
        id: item.id,
        offsetX: event.clientX - item.x,
        offsetY: event.clientY - item.y
      };
    });

    node.addEventListener("pointermove", (event) => {
      if (!dragInfo || dragInfo.id !== item.id) {
        return;
      }

      const boardRect = boardEl.getBoundingClientRect();
      item.x = clamp(event.clientX - boardRect.left - dragInfo.offsetX, 0, boardRect.width - 56);
      item.y = clamp(event.clientY - boardRect.top - dragInfo.offsetY, 0, boardRect.height - 56);
      node.style.left = `${item.x}px`;
      node.style.top = `${item.y}px`;
    });

    node.addEventListener("pointerup", () => {
      if (!dragInfo || dragInfo.id !== item.id) {
        return;
      }

      dragInfo = null;
      checkMerge(item.id);
      persist();
      renderInstances();
      renderElements();
    });

    boardEl.appendChild(node);
  });
}

function checkMerge(draggedId) {
  const a = state.instances.find((x) => x.id === draggedId);
  if (!a) {
    return;
  }

  const overlapTarget = state.instances.find((b) => {
    if (b.id === a.id) {
      return false;
    }

    return isColliding(a, b);
  });

  if (!overlapTarget) {
    return;
  }

  if (a.emoji !== overlapTarget.emoji) {
    return;
  }

  const next = evolveEmoji(a.emoji);

  state.instances = state.instances.filter((unit) => unit.id !== a.id && unit.id !== overlapTarget.id);
  state.instances.push(makeInstance(next, (a.x + overlapTarget.x) / 2, (a.y + overlapTarget.y) / 2));

  if (!state.discovered.includes(next)) {
    state.discovered.push(next);
  }
}

function evolveEmoji(current) {
  const index = EMOJI_CHAIN.indexOf(current);
  if (index === -1 || index === EMOJI_CHAIN.length - 1) {
    return EMOJI_CHAIN[EMOJI_CHAIN.length - 1];
  }
  return EMOJI_CHAIN[index + 1];
}

function isColliding(first, second) {
  const size = 54;
  return (
    first.x < second.x + size &&
    first.x + size > second.x &&
    first.y < second.y + size &&
    first.y + size > second.y
  );
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
