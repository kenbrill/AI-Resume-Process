// Injected into the active page. Cleans the page text into a Markdown file,
// asks the background to save it (plus skills.md / stories.md when configured)
// into the downloads subfolder, and copies a short prompt to the clipboard for
// pasting into the CLI-AI CLI.
// Relies on `api`, `DEFAULT_PROMPT`, and `DEFAULT_SETTINGS`
// from defaults.js.

const BOILERPLATE_SELECTORS = [
  "script", "style", "noscript", "iframe", "svg", "canvas",
  "form", "button", "input", "select", "textarea",
  "img", "picture", "figure", "figcaption",
  "nav", "header", "footer", "aside",
  '[role="navigation"]', '[role="banner"]', '[role="contentinfo"]',
  '[role="complementary"]', '[role="search"]', '[role="form"]',
  '[aria-hidden="true"]', "[hidden]",
  '[style*="display:none"]', '[style*="display: none"]',
  ".nav", ".navbar", ".navigation", ".menu", ".header", ".footer",
  ".sidebar", ".breadcrumb", ".breadcrumbs", ".pagination", ".toolbar",
  '[class*="cookie"]', '[id*="cookie"]', '[class*="advert"]',
  '[class*="ad-banner"]', ".advertisement", '[id*="advert"]',
  '[class*="share"]', '[class*="social"]', '[class*="newsletter"]',
  '[class*="signup"]', '[class*="subscribe"]', '[class*="modal"]',
  '[class*="popup"]', '[class*="chatbot"]', '[class*="feedback"]',
].join(",");

function cleanPageText() {
  const selection = window.getSelection()
    ? window.getSelection().toString().trim()
    : "";
  if (selection) return selection;

  const container =
    document.querySelector('main, article, [role="main"]') || document.body;
  const clone = container.cloneNode(true);
  clone.querySelectorAll(BOILERPLATE_SELECTORS).forEach((el) => el.remove());

  return (clone.textContent || "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildMarkdown(cleanedText) {
  const title = (document.title || "Job listing").trim();
  return [
    `# ${title}`,
    "",
    `- Source: ${location.href}`,
    "",
    cleanedText || "_No content extracted._",
  ].join("\n");
}

function buildExtraMarkdown(title, body) {
  return [`# ${title}`, "", body].join("\n");
}

function slugify(value, maxLen) {
  const slug = String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return maxLen ? slug.slice(0, maxLen).replace(/-+$/g, "") : slug;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function findOrgName(data) {
  if (Array.isArray(data)) {
    for (const item of data) {
      const name = findOrgName(item);
      if (name) return name;
    }
    return "";
  }
  if (!data || typeof data !== "object") return "";

  if (Array.isArray(data["@graph"])) {
    for (const node of data["@graph"]) {
      const name = findOrgName(node);
      if (name) return name;
    }
  }

  const hiringOrg = data.hiringOrganization || data.employer;
  if (hiringOrg) {
    if (typeof hiringOrg === "string") return hiringOrg.trim();
    if (hiringOrg.name) return String(hiringOrg.name).trim();
  }

  const type = Array.isArray(data["@type"]) ? data["@type"] : [data["@type"]];
  if (type.some((t) => typeof t === "string" && /organization/i.test(t)) && data.name) {
    return String(data.name).trim();
  }

  return "";
}

function detectCompanyName() {
  // 1. JobPosting / Organization structured data (most reliable).
  const scripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    const name = findOrgName(parseJson(script.textContent));
    if (name) return name;
  }

  // 2. Meta tags (often the company on its own careers page).
  const meta = document.querySelector(
    'meta[name="author"], meta[name="publisher"], meta[name="copyright"]'
  );
  if (meta && meta.content && meta.content.trim()) return meta.content.trim();

  // 3. Best-effort split of the page title ("Role — Company", "Role at Company").
  const title = (document.title || "").trim();
  const parts = title
    .split(/\s+(?:[-–—|·])\s+|\s+at\s+|\s+@\s+/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 1) return parts[parts.length - 1];

  return "";
}

function buildPrompt(template, vars) {
  return Object.keys(vars).reduce(
    (text, key) => text.replaceAll(`{${key}}`, vars[key]),
    template
  );
}

function sanitizeSubfolder(value) {
  return String(value || "job-apps")
    .trim()
    .replace(/[/\\]/g, "")
    .replace(/\.\./g, "");
}

function joinPath(subfolder, name) {
  return subfolder ? `${subfolder}/${name}` : name;
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function showToast(message) {
  const el = document.createElement("div");
  el.textContent = message;
  el.style.cssText = [
    "position:fixed",
    "bottom:24px",
    "left:50%",
    "transform:translateX(-50%)",
    "background:#111827",
    "color:#fff",
    "padding:10px 18px",
    "border-radius:8px",
    "font:14px/1.4 -apple-system,'Segoe UI',Roboto,sans-serif",
    "z-index:2147483647",
    "box-shadow:0 4px 16px rgba(0,0,0,0.35)",
    "opacity:0",
    "transition:opacity 0.15s ease",
  ].join(";");
  document.documentElement.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
  });
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 200);
  }, 3500);
}

(async function () {
  const settings = await api.storage.local.get(DEFAULT_SETTINGS);

  const cleaned = cleanPageText();
  const markdown = buildMarkdown(cleaned);

  const company = detectCompanyName();
  const title = (document.title || "").trim();
  const roleSlug =
    slugify(
      company ? title.replace(new RegExp(escapeRegExp(company), "gi"), " ") : title,
      40
    ) || "job-listing";
  const companySlug = slugify(company, 30);
  const folderName = [companySlug, roleSlug].filter(Boolean).join("-");
  const filename = `${roleSlug}.md`;

  const subfolder = sanitizeSubfolder(settings.destinationFolder);
  const jobFolder = joinPath(subfolder, folderName);
  const downloadPath = joinPath(jobFolder, filename);

  const extraSkills = (settings.extraSkills || "").trim();
  const extraStories = (settings.extraStories || "").trim();

  const files = [{ filename: downloadPath, content: markdown }];
  const extraRefs = [];

  if (extraSkills) {
    files.push({
      filename: joinPath(subfolder, "skills.md"),
      content: buildExtraMarkdown(
        "Additional skills & abilities (not in résumé)",
        extraSkills
      ),
    });
    extraRefs.push(
      `${joinPath(subfolder, "skills.md")} (skills/abilities not on my résumé)`
    );
  }
  if (extraStories) {
    files.push({
      filename: joinPath(subfolder, "stories.md"),
      content: buildExtraMarkdown("Stories & accomplishments", extraStories),
    });
    extraRefs.push(
      `${joinPath(subfolder, "stories.md")} (accomplishments/stories to draw on)`
    );
  }

  const extraFiles = extraRefs.length
    ? `, plus ${extraRefs.join(" and ")} — mention these only where they genuinely strengthen the letter`
    : "";

  const prompt = buildPrompt(settings.prompt || DEFAULT_PROMPT, {
    job_file: downloadPath,
    job_dir: jobFolder,
    resume_file: joinPath(
      subfolder,
      settings.resumeFile || DEFAULT_SETTINGS.resumeFile
    ),
    output_base: settings.outputBase || DEFAULT_SETTINGS.outputBase,
    extra_files: extraFiles,
  });

  const copied = await copyToClipboard(prompt);

  let downloaded = false;
  try {
    const res = await api.runtime.sendMessage({
      type: "cli-ai-download",
      files,
    });
    downloaded = !!(res && res.ok);
  } catch {
    downloaded = false;
  }

  showToast(
    downloaded
      ? `Saved ${files.length} file(s) · prompt copied — run CLI-AI from your downloads folder.`
      : copied
        ? "Prompt copied, but saving the files failed."
        : "Something went wrong."
  );
})();
