const cursorEl = document.getElementById("cursor-status");
const openaiEl = document.getElementById("openai-status");

function label(value) {
  return value === "configured" ? "Configured" : "Missing";
}

async function loadStatus() {
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    if (!response.ok) throw new Error("Status request failed");
    const data = await response.json();
    cursorEl.textContent = label(data.cursor);
    openaiEl.textContent = label(data.openai);
  } catch {
    cursorEl.textContent = "Unavailable";
    openaiEl.textContent = "Unavailable";
  }
}

loadStatus();
