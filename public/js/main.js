(function () {
  document.documentElement.classList.add("js");

  var menu = document.querySelector(".menu"), nav = document.querySelector(".nav");
  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "Close" : "Menu";
  });

  var form = document.querySelector("form");
  if (!form) return;
  var status = document.querySelector("[data-status]");
  var button = form.querySelector("button");
  var params = new URLSearchParams(location.search);
  var product = params.get("product");
  if (product) form.elements.message.value = "I would like the price and availability for: " + product.slice(0, 80);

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
