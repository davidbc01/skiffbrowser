// The message line of a page: hidden when there is nothing to say, with an icon for success and errors.

import { icon } from "./icons";

export type Kind = "info" | "ok" | "error";

// Returns the function that writes in the given element. `onOk` runs after every success message.
export function createStatus(
  element: HTMLElement,
  onOk?: () => void,
): (text: string, kind?: Kind) => void {
  return (text, kind = "info") => {
    if (!text) {
      element.hidden = true;
      element.replaceChildren();
      return;
    }

    const message = document.createElement("span");
    message.textContent = text;
    element.dataset.kind = kind;
    element.replaceChildren(
      ...(kind === "info" ? [] : [icon(kind === "ok" ? "check" : "alert", 16)]),
      message,
    );
    element.hidden = false;
    if (kind === "ok") onOk?.();
  };
}