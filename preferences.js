"use strict";
const prefs = {
  memory: {},
  read(key) { try { return this.memory[key] ?? localStorage.getItem("awan." + key); } catch { return this.memory[key]; } },
  save(key, value) { this.memory[key]=value; try { localStorage.setItem("awan." + key, value); } catch {} }
};
const root = document.documentElement;
const darkSystem = matchMedia("(prefers-color-scheme: dark)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function setTheme() {
  root.dataset.theme = prefs.read("theme") || (darkSystem.matches ? "dark" : "light");
}
setTheme();
function applyMotionPreference() {
  root.classList.toggle("still", reduced.matches);
}
applyMotionPreference();
reduced.addEventListener("change", applyMotionPreference);
// Preserve old language bookmarks. Explicit links and shared URLs take priority.
const requested = new URLSearchParams(location.search).get("lang");
if (requested === "fi" && root.lang === "en") location.replace("fi/");
if (requested === "en" && root.lang === "fi") location.replace("../?lang=en");
if (!requested && root.lang === "en" && prefs.read("language") === "fi" && !location.hash) {
  location.replace("fi/");
}
document.addEventListener("DOMContentLoaded", () => {
  for (const link of document.querySelectorAll("nav a[lang]")) {
    link.addEventListener("click",()=>prefs.save("language",link.lang));
  }
});

