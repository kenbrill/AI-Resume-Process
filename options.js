// Options page: load and save the destination subfolder, filenames, extra
// skills/stories, and prompt.
// Relies on `api`, `DEFAULT_PROMPT`, and `DEFAULT_SETTINGS`
// from defaults.js.

const $ = (id) => document.getElementById(id);

function sanitizeSubfolder(value) {
  return String(value || DEFAULT_SETTINGS.destinationFolder)
    .trim()
    .replace(/[/\\]/g, "")
    .replace(/\.\./g, "");
}

async function load() {
  const s = await api.storage.local.get(DEFAULT_SETTINGS);
  $("destinationFolder").value =
    s.destinationFolder || DEFAULT_SETTINGS.destinationFolder;
  $("resumeFile").value = s.resumeFile || DEFAULT_SETTINGS.resumeFile;
  $("extraSkills").value = s.extraSkills || "";
  $("extraStories").value = s.extraStories || "";
  $("outputBase").value = s.outputBase || DEFAULT_SETTINGS.outputBase;
  $("prompt").value = s.prompt || DEFAULT_PROMPT;
}

function flash(message) {
  const el = $("status");
  el.textContent = message;
  clearTimeout(flash._t);
  flash._t = setTimeout(() => (el.textContent = ""), 2000);
}

$("save").addEventListener("click", async () => {
  await api.storage.local.set({
    destinationFolder: sanitizeSubfolder($("destinationFolder").value),
    resumeFile: $("resumeFile").value.trim() || DEFAULT_SETTINGS.resumeFile,
    extraSkills: $("extraSkills").value,
    extraStories: $("extraStories").value,
    outputBase: $("outputBase").value.trim() || DEFAULT_SETTINGS.outputBase,
    prompt: $("prompt").value,
  });
  flash("Saved ✓");
});

$("restore").addEventListener("click", () => {
  $("prompt").value = DEFAULT_PROMPT;
  flash("Default prompt restored — click Save to keep it.");
});

load();
