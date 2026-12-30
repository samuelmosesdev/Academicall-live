import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./index.css";
import "./dark-theme.css";
import "./upgrade.css";
import App from "./App.jsx";
import DialogProvider from "./components/ui/DialogProvider.jsx";

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="flex min-h-dvh items-center justify-center bg-bg-app p-6 text-center">
        <div className="max-w-md rounded-3xl border border-border-light bg-card-light p-8 shadow-sm">
          <h1 className="font-display text-xl font-semibold text-ink">Academicall could not load this page</h1>
          <p className="mt-2 text-sm text-ink-muted">Reload to retry. If it keeps happening, sign out and sign back in.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white">
            Reload
          </button>
        </div>
      </main>
    );
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppErrorBoundary>
      <DialogProvider>
        <App />
      </DialogProvider>
    </AppErrorBoundary>
  </StrictMode>
);