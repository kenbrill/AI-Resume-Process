// Shared globals for the AI-Resume-Process extension.
// Loaded before content.js (injected into pages) and before options.js (options page).

// Cross-browser API shim: Firefox exposes `browser`, Chrome exposes `chrome`.
var api = typeof browser !== "undefined" ? browser : chrome;

// Default prompt template. It's short so you can paste it straight into the
// CLI-AI CLI. Placeholders are filled in at copy time:
//   {job_file}    → full path of the generated Markdown job listing (relative
//                   to your downloads folder)
//   {job_dir}     → the listing's folder (where CLI-AI writes its output)
//   {resume_file} → your résumé file (path inside the destination folder)
//   {output_base} → base name for the cover-letter deliverables
//   {extra_files} → reference to skills.md / stories.md when provided
var DEFAULT_PROMPT = [
  "Read {job_file} (the job listing) and {resume_file} (my résumé){extra_files}.",
  "",
  "Write every output file into {job_dir}/ — the same folder as the job listing.",
  "",
  "1. Write a tailored, professional cover letter for this job, drawing on my résumé.",
  '2. Then give a "résumé match" analysis: which requirements I clearly meet, which I\'m missing or weak on, and concrete, honest suggestions to strengthen my application.',
  "",
  "Guidelines:",
  "- Cover letter: write in a natural, human tone — no inflated or promotional language. Only mention skills and experience that actually appear in my résumé or the extra files; do not invent, exaggerate, or overstate credentials. Do not claim a requirement is met if it isn't.",
  "- Match analysis: be candid. Clearly separate what I meet, what I partially meet, and what I'm missing. Do not gloss over or hide gaps; say plainly where I fall short and how to close the gap.",
  "- Voice: write in the active voice; avoid passive constructions.",
  "- Keywords: mirror the listing's key terms where they genuinely apply — but don't keyword-stuff or imply skills I don't have.",
  "- Avoid generic filler and buzzwords; be specific and concrete.",
  "",
  "Deliverables:",
  "- {output_base}.md — the cover letter in Markdown.",
  "- {output_base}.txt — a plain-text version for pasting into application form fields.",
  "- {output_base}.pdf — a PDF version, kept to one page (use a tool like pandoc; if none is available, tell me what to install).",
  "",
  "Put the match analysis in match-analysis.md (in {job_dir}/).",
].join("\n");

var DEFAULT_SETTINGS = {
  resumeFile: "resume.md",
  outputBase: "cover-letter",
  destinationFolder: "job-apps",
  extraSkills: "",
  extraStories: "",
  prompt: DEFAULT_PROMPT,
};
