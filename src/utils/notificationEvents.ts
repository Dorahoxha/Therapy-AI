type Listener = () => void;

const listeners = new Set<Listener>();

export const notificationEvents = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    // ✅ cleanup must return void, not boolean
    return () => {
      listeners.delete(listener);
    };
  },

  emit() {
    for (const l of listeners) {
      try {
        l();
      } catch {}
    }
  },
};
