/* Career applications attach a resume, so they POST as multipart/form-data
   to https://formsubmit.co/rob@syntericrobotics.com (file field name
   "attachment", 10 MB combined). The AJAX JSON endpoint cannot carry the
   file. No _captcha and no _next field. A valid form submits natively. */
(function () {
  var ENDPOINT = "https://formsubmit.co/rob@syntericrobotics.com";
  var MAX_RESUME_BYTES = 10 * 1024 * 1024;

  function isApplyForm(node) {
    return node && node.tagName === "FORM" && node.classList.contains("apply-form");
  }

  function resumeError(file) {
    if (!file) return "";
    if (!/\.(pdf|doc|docx)$/i.test(file.name)) return "Upload a PDF, DOC, or DOCX resume.";
    if (file.size <= 0) return "That resume file is empty.";
    if (file.size > MAX_RESUME_BYTES) return "Resume must be 10 MB or smaller.";
    return "";
  }

  document.addEventListener("change", function (event) {
    var input = event.target;
    if (!input || input.type !== "file" || !isApplyForm(input.form)) return;
    input.setCustomValidity(resumeError(input.files && input.files[0]));
  });

  document.addEventListener("input", function (event) {
    var field = event.target;
    if (!field || field.name !== "notes" || !isApplyForm(field.form)) return;
    field.setCustomValidity(field.value.trim() ? "" : "Tell us a bit about yourself.");
  });

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!isApplyForm(form)) return;
    form.action = ENDPOINT;
    form.method = "post";
    form.enctype = "multipart/form-data";
    var notes = form.querySelector('textarea[name="notes"]');
    var resume = form.querySelector('input[name="attachment"]');
    if (notes) notes.setCustomValidity(notes.value.trim() ? "" : "Tell us a bit about yourself.");
    if (resume) resume.setCustomValidity(resumeError(resume.files && resume.files[0]));
    if (!form.checkValidity()) {
      event.preventDefault();
      form.reportValidity();
    }
  }, true);
})();
