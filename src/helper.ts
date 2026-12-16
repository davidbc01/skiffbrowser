// Talks to the Skiff helper, the Rust program that runs on the computer (native messaging).

// The name the helper is registered with. It must be the same as in helper/install.ps1.
export const HOST_NAME = "com.skiffbrowser.helper";

// If the helper has not answered after this many milliseconds, it is treated as not working
const TIMEOUT_MS = 5000;

export type FailureKind = "missing" | "forbidden" | "other";

export class HelperFailure extends Error {
  constructor(
    readonly kind: FailureKind,
    message: string,
  ) {
    super(message);
  }
}

// Chrome describes the failure in English: "...host not found", "...host is forbidden"
export function classifyFailure(message: string): FailureKind {
  const text = message.toLowerCase();
  if (text.includes("not found")) return "missing";
  if (text.includes("forbidden")) return "forbidden";
  return "other";
}

// The command that builds the helper and registers it for this extension
export const installCommand = (extensionId: string): string =>
  `powershell -ExecutionPolicy Bypass -File .\\helper\\install.ps1 -ExtensionId ${extensionId}`;

function isPong(answer: unknown): answer is { type: "pong"; version: string } {
  if (typeof answer !== "object" || answer === null) return false;
  const value = answer as Record<string, unknown>;
  return value.type === "pong" && typeof value.version === "string";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new HelperFailure("other", `no answer after ${ms / 1000} seconds`)),
      ms,
    );
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

// Asks the helper if it is there. Resolves with its version, or rejects with a HelperFailure.
export async function pingHelper(): Promise<{ version: string }> {
  let answer: unknown;
  try {
    answer = await withTimeout(chrome.runtime.sendNativeMessage(HOST_NAME, { type: "ping" }), TIMEOUT_MS);
  } catch (error) {
    if (error instanceof HelperFailure) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new HelperFailure(classifyFailure(message), message);
  }

  if (!isPong(answer)) throw new HelperFailure("other", "unexpected answer");
  return { version: answer.version };
}