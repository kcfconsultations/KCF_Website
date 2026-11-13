let confirmDispatcher = null;

export function registerConfirmDispatcher(dispatcher) {
  confirmDispatcher = dispatcher;
  return () => {
    if (confirmDispatcher === dispatcher) {
      confirmDispatcher = null;
    }
  };
}

export function normalizeConfirmOptions(options = {}) {
  const raw =
    typeof options === "string" ? { message: options } : { ...options };
  return {
    title: raw.title || "Confirm action",
    message: raw.message || "",
    confirmLabel: raw.confirmLabel || "Confirm",
    cancelLabel: raw.cancelLabel || "Cancel",
    tone:
      raw.tone === "danger" || raw.tone === "info" ? raw.tone : "warning",
    resolve: raw.resolve,
  };
}

export function requestConfirm(options) {
  const detail = normalizeConfirmOptions(options);

  if (confirmDispatcher) {
    return Promise.resolve(confirmDispatcher(detail));
  }

  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }

  return new Promise((resolve) => {
    window.dispatchEvent(
      new CustomEvent("kcf-member-confirm", {
        detail: { ...detail, resolve },
      }),
    );
  });
}
