// Runs before the page is drawn, so dark mode does not flash white
try { document.documentElement.dataset.theme = localStorage.getItem("theme") === "dark" ? "dark" : "light"; } catch (e) {}
