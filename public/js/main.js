(function () {
  document.documentElement.classList.add("js");

  var menu = document.querySelector(".menu"), nav = document.querySelector(".nav");
  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "Close" : "Menu";
  });

  // Keeps a copy of the site in the browser, so pages open at once (see sw.js)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js");
    navigator.serviceWorker.addEventListener("message", function (e) {
      // A newer version was fetched. Show it, unless the visitor is filling in the form.
      var typed = Array.from(document.querySelectorAll("input,textarea")).some(function (x) { return x.value; });
      if (e.data === "updated" && !typed && scrollY < 200) location.reload();
    });
  }

  var root = document.documentElement, toggle = document.querySelector(".theme");
  function label() {
    toggle.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  label();
  toggle.addEventListener("click", function () {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    label();
  });

  // Cards tilt a little towards the mouse
  if (matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) {
    document.querySelectorAll(".good,.tile").forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var b = card.getBoundingClientRect();
        card.style.setProperty("--ry", ((e.clientX - b.left) / b.width - .5) * 9 + "deg");
        card.style.setProperty("--rx", (.5 - (e.clientY - b.top) / b.height) * 9 + "deg");
      });
      card.addEventListener("pointerleave", function () {
        card.style.removeProperty("--ry");
        card.style.removeProperty("--rx");
      });
    });
  }

  var form = document.querySelector("form");
  if (!form) return;
  var status = document.querySelector("[data-status]");
  var button = form.querySelector("button");
  var params = new URLSearchParams(location.search);

  function say(text) { status.textContent = text; status.hidden = false; }
  if (params.has("sent")) say("Your enquiry has been sent. We will contact you on the number you gave.");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    button.disabled = true;
    button.textContent = "Sending";
    fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) throw new Error(data.error);
        form.reset();
        say("Your enquiry has been sent. We will contact you on the number you gave.");
      });
    }).catch(function (err) {
      var known = err instanceof Error && !(err instanceof TypeError) && !(err instanceof SyntaxError) && err.message;
      say(known || "Your enquiry was not sent. Check your internet connection and try again, or call +92 315 4868534.");
    }).then(function () {
      button.disabled = false;
      button.textContent = "Send enquiry";
    });
  });
})();
