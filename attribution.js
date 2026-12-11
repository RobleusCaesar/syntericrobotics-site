/* First-touch lead attribution for pilot forms.
   Captured on the first pageview of a session and stored in localStorage
   (survives later visits) and sessionStorage (this tab). Never overwritten
   once written. submission_page is set at submit time, not at capture. */
(function () {
  var LOCAL_KEY = "synteric_attr_v1";
  var SESSION_KEY = "synteric_attr_session";
  var FIELDS = [
    "initial_referrer",
    "landing_page",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "first_visit_at"
  ];

  function readStore(store, key) {
    try {
      var raw = store.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeStore(store, key, value) {
    try {
      store.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function utmFromLocation() {
    var params = new URLSearchParams(window.location.search);
    function pick(name) {
      var value = params.get(name);
      return value == null ? "" : value;
    }
    return {
      utm_source: pick("utm_source"),
      utm_medium: pick("utm_medium"),
      utm_campaign: pick("utm_campaign"),
      utm_term: pick("utm_term"),
      utm_content: pick("utm_content")
    };
  }

  function freshRecord() {
    var utm = utmFromLocation();
    return {
      initial_referrer: document.referrer || "",
      landing_page: window.location.href,
      utm_source: utm.utm_source,
      utm_medium: utm.utm_medium,
      utm_campaign: utm.utm_campaign,
      utm_term: utm.utm_term,
      utm_content: utm.utm_content,
      first_visit_at: new Date().toISOString()
    };
  }

  function capture() {
    var sessionRecord = readStore(window.sessionStorage, SESSION_KEY);
    if (sessionRecord) return sessionRecord;

    var stored = readStore(window.localStorage, LOCAL_KEY);
    var record = stored || freshRecord();
    if (!stored) writeStore(window.localStorage, LOCAL_KEY, record);
    writeStore(window.sessionStorage, SESSION_KEY, record);
    return record;
  }

  function hiddenInput(form, name) {
    var input = form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!input) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      form.appendChild(input);
    }
    return input;
  }

  function fill(form) {
    if (!form || !form.querySelector) return;
    var record = capture() || {};
    FIELDS.forEach(function (name) {
      hiddenInput(form, name).value = record[name] || "";
    });
    hiddenInput(form, "submission_page").value = window.location.href;
  }

  capture();

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.hasAttribute || !form.hasAttribute("data-pilot-form")) return;
    fill(form);
  }, true);

  window.SyntericAttribution = { capture: capture, fill: fill };
})();
