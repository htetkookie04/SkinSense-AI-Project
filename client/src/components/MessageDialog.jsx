import { useEffect, useRef, useState } from "react";

import { dismissMessage, subscribeToMessages } from "../lib/notify";
import "./MessageDialog.css";

const TITLES = {
  success: "Success",
  info: "Notice",
  warning: "Please note",
  error: "Something went wrong",
};

const ICONS = {
  success: "✓",
  info: "i",
  warning: "!",
  error: "×",
};

// Popup for every site message. Stays open until the user presses OK
// (or Enter / Escape); queued messages then show one after another.
export default function MessageDialog() {
  const [message, setMessage] = useState(null);
  const okRef = useRef(null);

  useEffect(() => subscribeToMessages(setMessage), []);

  useEffect(() => {
    if (!message) return undefined;

    // Move focus to OK so Enter closes it, and restore focus afterwards
    const previousFocus = document.activeElement;
    okRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissMessage();
      }
      // Keep keyboard focus on the dialog's only button
      if (event.key === "Tab") {
        event.preventDefault();
        okRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [message]);

  if (!message) return null;

  return (
    <div className="message-overlay" key={message.id}>
      <div
        className={`message-dialog message-${message.type}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="message-title"
        aria-describedby="message-text"
      >
        <span className="message-icon" aria-hidden="true">
          {ICONS[message.type]}
        </span>
        <h2 id="message-title" className="message-title">
          {TITLES[message.type]}
        </h2>
        <p id="message-text" className="message-text">
          {message.message}
        </p>
        <button
          type="button"
          ref={okRef}
          className="message-ok"
          onClick={dismissMessage}
        >
          OK
        </button>
      </div>
    </div>
  );
}
