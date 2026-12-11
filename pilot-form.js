/* Pilot request forms post JSON to FormSubmit's AJAX endpoint.
   MARKETS are checkboxes named "markets"; the payload sends one
   comma-separated "markets" string, matching the original form.
   Success is the string "true". A sending flag blocks double submits.
   Without this script the form still POSTs natively to the same address. */
(function () {
  var ENDPOINT = "https://formsubmit.co/ajax/rob@syntericrobotics.com";

  function checkedMarkets(form) {
    return Array.prototype.map.call(
      form.querySelectorAll('input[name="markets"]:checked'),
      function (input) { return input.value; }
    );
  }

  function payloadFrom(form) {
    if (window.SyntericAttribution) window.SyntericAttribution.fill(form);
    var payload = {};
    var data = new FormData(form);
    data.forEach(function (value, key) {
      if (key === "markets") return;
      payload[key] = value;
    });
    payload.markets = checkedMarkets(form).join(", ");
    if (!payload._subject) payload._subject = "Synteric pilot request";
    return payload;
  }

  function showError(form) {
    var error = form.querySelector("[data-form-error]");
    if (!error) return;
    error.hidden = false;
    error.textContent = "COULDN\u2019T SEND. CHECK YOUR CONNECTION AND TRY AGAIN.";
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.hasAttribute || !form.hasAttribute("data-pilot-form")) return;
    event.preventDefault();
    if (form.getAttribute("data-sending") === "true") return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    form.setAttribute("data-sending", "true");
    var error = form.querySelector("[data-form-error]");
    if (error) error.hidden = true;

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payloadFrom(form))
    })
      .then(function (response) {
        return response.json().then(
          function (body) { return { ok: response.ok, body: body }; },
          function () { return { ok: response.ok, body: {} }; }
        );
      })
      .then(function (result) {
        if (!result.ok || String(result.body && result.body.success) !== "true") {
          throw new Error("send failed");
        }
        form.setAttribute("data-sending", "false");
        form.hidden = true;
        var done = document.getElementById(form.getAttribute("data-success"));
        if (!done && form.parentElement) done = form.parentElement.querySelector("[data-form-success]");
        if (done) {
          done.hidden = false;
          if (typeof done.focus === "function") done.focus();
        }
      })
      .catch(function () {
        form.setAttribute("data-sending", "false");
        showError(form);
      });
  });
})();
