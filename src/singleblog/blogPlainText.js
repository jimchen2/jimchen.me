// Plain-text extraction for the "Copy whole blog" button.
//
// The site only stores rendered HTML in Redis (see src/lib/blogs.js), so the
// button copies the rendered article as readable plain text: the post title
// followed by the body of `.blog-content`. Code blocks keep their code,
// links keep their URL as `text (https://…)`, images become `[image: alt]`,
// and KaTeX maths is restored from its TeX annotation (`$…$`) instead of the
// fragmented rendered glyphs. The per-code-block Copy buttons/notifications
// that CodeBlock renders inside the article are stripped out.

const SKIP_TAGS = new Set(["STYLE", "SCRIPT", "IFRAME", "VIDEO", "AUDIO", "SOURCE"]);

const BLOCK_TAGS = new Set([
  "ADDRESS",
  "ARTICLE",
  "BLOCKQUOTE",
  "DD",
  "DIV",
  "DL",
  "DT",
  "FIGCAPTION",
  "FIGURE",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "HEADER",
  "LI",
  "OL",
  "P",
  "PRE",
  "SECTION",
  "TABLE",
  "TR",
  "UL",
]);

function isSkipped(node) {
  return (
    SKIP_TAGS.has(node.tagName) ||
    node.classList?.contains("copy-button") ||
    node.classList?.contains("copied-notification")
  );
}

function extractNode(node) {
  if (node.nodeType === 3) {
    return node.textContent || "";
  }
  if (node.nodeType !== 1 || isSkipped(node)) {
    return "";
  }

  // KaTeX renders maths as nested spans; the original TeX is kept in an
  // <annotation> element, which is far more useful when pasted as text.
  if (node.classList?.contains("katex")) {
    const annotation = node.querySelector('annotation[encoding="application/x-tex"]');
    const tex = annotation?.textContent?.trim();
    if (tex) {
      return `$${tex}$`;
    }
  }

  if (node.tagName === "IMG") {
    const alt = node.getAttribute("alt")?.trim();
    return alt ? `[image: ${alt}]` : "";
  }

  if (node.tagName === "BR") {
    return "\n";
  }

  const separator = node.tagName === "TD" || node.tagName === "TH" ? " " : "";
  const inner = Array.from(node.childNodes || [])
    .map(extractNode)
    .join(separator);

  if (node.tagName === "A") {
    const href = node.getAttribute("href") || "";
    if (!href || href.startsWith("#")) {
      return inner;
    }
    let absolute = href;
    try {
      const base =
        typeof window !== "undefined" ? window.location.href : "https://jimchen.me/";
      absolute = new URL(href, base).href;
    } catch {
      return inner;
    }
    if (!/^https?:\/\//.test(absolute) || inner.trim() === absolute) {
      return inner;
    }
    return `${inner} (${absolute})`;
  }

  if (node.tagName === "TD" || node.tagName === "TH") {
    return inner.trim() ? `${inner.trim()} ` : "";
  }

  if (node.tagName === "LI") {
    return inner.trim() ? `${inner.trim()}\n` : "";
  }

  if (BLOCK_TAGS.has(node.tagName)) {
    return `\n\n${inner}\n\n`;
  }

  return inner;
}

/**
 * Title + article body as plain text, ready for the clipboard.
 * Returns just the cleaned title if the article body is not on the page.
 */
export function extractBlogPlainText(title) {
  // Match BlogTitle, which renders the filename-style title with spaces.
  const cleanTitle = (title || "").split("-").join(" ").replace(/\s+/g, " ").trim();

  const article =
    typeof document !== "undefined" ? document.querySelector(".blog-content") : null;
  if (!article) {
    return cleanTitle;
  }

  const clone = article.cloneNode(true);
  clone
    .querySelectorAll("style, script, .copy-button, .copied-notification")
    .forEach((node) => node.remove());

  const raw = Array.from(clone.childNodes || []).map(extractNode).join("");
  const body = raw
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return [cleanTitle, body].filter(Boolean).join("\n\n");
}

/** Copy text to the clipboard, falling back to a temporary textarea. */
export async function copyTextToClipboard(text) {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea fallback (e.g. permissions, older browsers).
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
