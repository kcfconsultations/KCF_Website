let toastDispatcher = null;

export function registerEventToastDispatcher(dispatcher) {
  toastDispatcher = dispatcher;
}

export function showEventToast({ type = "success", title, message }) {
  if (typeof window === "undefined") return;
  if (toastDispatcher) {
    toastDispatcher({ type, title, message });
  } else {
    window.dispatchEvent(
      new CustomEvent("kcf-event-toast", {
        detail: { type, title, message },
      }),
    );
  }
}
