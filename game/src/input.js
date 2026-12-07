// Keyboard and mouse for Kampung Cup Soccer. WASD or arrows run,
// Shift sprints, Space or X shoots, Z or C passes, a mouse click
// passes to that spot and a right click shoots at it. P pauses,
// M mutes, R restarts, Enter starts.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    aim: null,
    pressed: new Set(),
    clicks: [],
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener("blur", () => input.keys.clear());

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener("mousemove", (event) => {
    input.aim = toGame(event);
  });
  canvas.addEventListener("mousedown", (event) => {
    input.clicks.push({ ...toGame(event), button: event.button });
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  return input;
}

export function readHuman(input, controlled) {
  const k = input.keys;
  const moveX = (k.has("d") || k.has("arrowright") ? 1 : 0)
    - (k.has("a") || k.has("arrowleft") ? 1 : 0);
  const moveY = (k.has("s") || k.has("arrowdown") ? 1 : 0)
    - (k.has("w") || k.has("arrowup") ? 1 : 0);
  return {
    player: controlled,
    moveX,
    moveY,
    sprint: k.has("shift"),
    aim: input.aim,
  };
}

// One-shot keys and clicks, drained once per frame by the main loop.
export function drainActions(input) {
  const actions = { keys: new Set(input.pressed), clicks: input.clicks.splice(0) };
  input.pressed.clear();
  return actions;
}
