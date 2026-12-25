(function () {
  var site = window.SITE || {};
  document.documentElement.classList.add("js");

  var menu = document.querySelector(".menu"), nav = document.querySelector(".nav");
  menu.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "Close" : "Menu";
  });

  // Show only the contact details that have been filled in
  var shown = 0;
  document.querySelectorAll("[data-detail]").forEach(function (row) {
    var key = row.dataset.detail, value = site[key];
    if (!value) return;
    var slot = row.querySelector("dd");
    var href = key === "email" ? "mailto:" + value
      : key === "phone" ? "tel:" + value.replace(/[^+\d]/g, "")
      : key === "whatsapp" ? "https://wa.me/" + value.replace(/\D/g, "") : "";
    var el = href ? document.createElement("a") : document.createElement("span");
    if (href) el.href = href;
    el.textContent = key === "whatsapp" ? "+" + value.replace(/\D/g, "") : value;
    slot.appendChild(el);
    row.hidden = false;
    shown++;
  });
  var pending = document.querySelector("[data-pending]");
  if (pending) pending.hidden = shown > 0;

  var form = document.querySelector("form");
  if (!form) return;
  var product = new URLSearchParams(location.search).get("product");
  if (product) form.message.value = "I would like the price and stock for: " + product.slice(0, 80);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var status = document.querySelector("[data-status]");
    var text = "Name: " + form.name.value + "\nShop: " + form.shop.value +
      "\nCity: " + form.city.value + "\n\n" + form.message.value;
    status.hidden = false;
    if (site.whatsapp) {
      window.open("https://wa.me/" + site.whatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(text), "_blank", "noopener");
      status.textContent = "WhatsApp has opened with your enquiry. Press send there to reach us.";
    } else if (site.email) {
      location.href = "mailto:" + site.email + "?subject=" + encodeURIComponent("Order enquiry") + "&body=" + encodeURIComponent(text);
      status.textContent = "Your email app has opened with your enquiry. Press send there to reach us.";
    } else {
      status.textContent = "Your enquiry has not been sent. Our contact number is still being added, so please try again soon.";
    }
  });
})();
