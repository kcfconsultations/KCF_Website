let toastDispatcher = null;

export function registerToastDispatcher(dispatcher) {
  toastDispatcher = dispatcher;
}

export function showToast({ type = "success", title, message }) {
  if (typeof window !== "undefined") {
    if (toastDispatcher) {
      toastDispatcher({ type, title, message });
    } else {
      window.dispatchEvent(
        new CustomEvent("kcf-apple-toast", {
          detail: { type, title, message },
        }),
      );
    }
  }
}
