import React, { useEffect, useRef, useState } from "react";
import { copyTextToClipboard, extractBlogPlainText } from "./blogPlainText";

// "Copy whole blog" button shown in BlogHeader next to the tags.
// Copies the post title + full article body as plain text (see
// blogPlainText.js) and briefly changes to "Copied!", like the per-code-block
// copy buttons in codeBlock.js. Uses its own `blog-copy-button` class rather
// than `copy-button`, which is absolutely positioned inside code blocks.
function BlogCopyButton({ title }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const text = extractBlogPlainText(title);
    if (!text) {
      return;
    }

    const ok = await copyTextToClipboard(text);
    if (!ok) {
      return;
    }

    setCopied(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className="blog-copy-button"
      data-copied={copied || undefined}
      onClick={handleCopy}
      aria-label="Copy whole blog post to clipboard"
      title="Copy whole blog post"
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

export default BlogCopyButton;
