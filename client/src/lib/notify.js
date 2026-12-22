// Site-wide messages, shown one at a time in a popup with an OK button
// (see components/MessageDialog.jsx). Same call style as before:
// toast.success("Saved!"), toast.warning("..."), toast.error("..."), toast.info("...")

const queue = [];
const listeners = new Set();
let nextId = 1;

function emit() {
  listeners.forEach((listener) => listener(queue[0] || null));
}

function show(type, message) {
  queue.push({ id: nextId++, type, message: String(message) });
  if (queue.length === 1) emit();
}

// Close the current message and show the next one, if any
export function dismissMessage() {
  queue.shift();
  emit();
}

// Returns an unsubscribe function
export function subscribeToMessages(listener) {
  listeners.add(listener);
  listener(queue[0] || null);
  return () => listeners.delete(listener);
}

export const toast = {
  success: (message) => show("success", message),
  info: (message) => show("info", message),
  warning: (message) => show("warning", message),
  error: (message) => show("error", message),
};
