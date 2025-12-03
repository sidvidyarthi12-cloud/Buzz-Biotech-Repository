// This file must be imported first in the main entry point (index.tsx)
// to catch any runtime errors during app initialization.

let hasShownError = false;

function displayErrorOverlay(errorMessage: string): void {
  if (hasShownError) return;
  hasShownError = true;

  const overlay = document.createElement("div");
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(11, 15, 20, 0.8);
    color: #F5EFE6;
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  `;

  const modal = document.createElement("div");
  modal.style.cssText = `
    max-width: 720px;
    width: 100%;
    background: #0B0F14;
    border: 1px solid #C8A96B;
    border-radius: 12px;
    padding: 20px 24px;
    box-shadow: 0 10px 25px rgba(0,0,0,0.5);
  `;
  
  modal.innerHTML = `
    <h3 style="margin: 0 0 12px; font-weight: 600; font-size: 18px; color: #C8A96B;">Application Error</h3>
    <pre style="white-space: pre-wrap; font-family: ui-monospace, Menlo, Consolas, 'Courier New', monospace; font-size: 14px; line-height: 1.5; max-height: 40vh; overflow-y: auto; background: #1e2630; padding: 12px; border-radius: 6px;">${errorMessage}</pre>
    <p style="margin: 16px 0 0; font-size: 13px; opacity: 0.8;">
      An unexpected error occurred. Please try refreshing the page. If the problem persists, check the browser console for more details.
    </p>
  `;

  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  console.error("[MedTodo App] Uncaught Runtime Error:", errorMessage);
}

window.addEventListener("error", (event: ErrorEvent) => {
    const error = event.error;
    const message = error instanceof Error 
        ? (error.stack || error.message)
        : event.message || 'An unknown error occurred.';
    displayErrorOverlay(message);
});

window.addEventListener("unhandledrejection", (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message = reason instanceof Error
        ? (reason.stack || reason.message)
        : String(reason) || 'An unknown promise rejection occurred.';
    displayErrorOverlay(message);
});
