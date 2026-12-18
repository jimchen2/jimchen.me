#!/usr/bin/env node
// scripts/import-blogs.js
//
// Walks the repository for markdown files and imports them into Redis —
// the only place blog posts live now; interactions are also Redis-backed.
//
// Usage:   node scripts/import-blogs.js
// Env:     REDIS_URL   e.g. redis://localhost:6379 or rediss://...
//
// Behavior is identical to the original Postgres import script: skip
// unchanged posts via markdown_hash, update changed ones, delete posts that
// no longer exist in the repository, then print per-year statistics.
const fs = require("fs").promises;
const path = require("path");
const dotenv = require("dotenv");
const MarkdownIt = require("markdown-it");
const katexPlugin = require("@vscode/markdown-it-katex").default;
const jsdom = require("jsdom");
const { JSDOM } = jsdom;
const crypto = require("crypto");

const redisConnect = require("../src/lib/redis");
const blogs = require("../src/lib/blogs");

class Utils {
  static parseMarkdownMetadata(content) {
    let metadata = {};
    let body = content;
    if (content.startsWith("---")) {
      try {
        const endIdx = content.indexOf("---", 3);
        const metadataLines = content.slice(3, endIdx).trim().split("\n");
        for (const line of metadataLines) {
          const firstColonIndex = line.indexOf(":");
          if (firstColonIndex !== -1) {
            const key = line.slice(0, firstColonIndex).trim();
            const value = line.slice(firstColonIndex + 1).trim();
            metadata[key] = value;
          }
        }
        body = content.slice(endIdx + 3).trim();
      } catch (error) {
        console.error("Error parsing metadata:", error);
        body = content;
      }
    }
    return { metadata, body };
  }

  // Remove HTML comments from markdown content
  static removeHtmlComments(content) {
    return content.replace(/<!--[\s\S]*?-->/g, '');
  }

  static countWords(htmlText) {
    const dom = new JSDOM(htmlText);
    const textContent = dom.window.document.body.textContent || "";
    const cleanedText = textContent.trim();
    if (!cleanedText) return 0;

    const chineseCharRegex = /[\u4E00-\u9FFF]/g;
    const chineseChars = (cleanedText.match(chineseCharRegex) || []).length;
    const nonChineseText = cleanedText.replace(chineseCharRegex, "");
    const nonChineseWords = nonChineseText
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0).length;
    return chineseChars + nonChineseWords;
  }

  static getPreviewText(markdownContent) {
    const lines = markdownContent.split("\n");
    let currentParagraph = "";
    const md = new MarkdownIt({ html: false });

    let result = "";
    let wordCount = 0;

    const processText = (text) => {
      for (let i = 0; i < text.length && wordCount < 35; i++) {
        const char = text[i];

        if (/[\u4E00-\u9FFF]/.test(char)) {
          result += char;
          wordCount++;
        } else if (/\s/.test(char)) {
          result += char;
        } else {
          let word = "";
          while (i < text.length && !/\s/.test(text[i]) && !/[\u4E00-\u9FFF]/.test(text[i])) {
            word += text[i];
            i++;
          }
          i--;

          if (word && wordCount < 35) {
            result += word;
            wordCount++;
          }
        }
      }
      return wordCount >= 35;
    };

    // Process lines and paragraphs on-the-fly
    for (const line of lines) {
      if (wordCount >= 35) break;

      if (line.trim().startsWith("#") || line.trim().startsWith("!")) {
        continue;
      }

      if (line.trim() === "") {
        if (currentParagraph) {
          const plainText = md
            .render(currentParagraph.trim())
            .replace(/<[^>]+>/g, "")
            .trim();
          if (plainText) {
            if (result) result += " ";
            if (processText(plainText)) break;
          }
          currentParagraph = "";
        }
      } else if (!line.trim().startsWith("<") && !line.trim().startsWith("-") && !line.trim().startsWith(">")) {
        currentParagraph += line + " ";
      }
    }

    // Process final paragraph if we haven't reached 35 words yet
    if (wordCount < 35 && currentParagraph) {
      const plainText = md
        .render(currentParagraph.trim())
        .replace(/<[^>]+>/g, "")
        .trim();
      if (plainText) {
        if (result) result += " ";
        processText(plainText);
      }
    }

    return result;
  }

  static async processMarkdownFile(filePath) {
    const content = await fs.readFile(filePath, "utf-8");

    const { metadata, body } = Utils.parseMarkdownMetadata(content);

    // Remove HTML comments from the body
    const cleanBody = Utils.removeHtmlComments(body);

    if (!Object.keys(metadata).length) {
      return null;
    }

    const filename = path.basename(filePath);
    const title = path.basename(filePath, ".md").replace(/^\.+/, "");
    const unlisted = filename.startsWith(".") ||
      ["true", "yes", "1"].includes(String(metadata.unlisted).trim().toLowerCase());

    const normalizedPath = filePath.replace(/\\/g, "/");
    const parts = normalizedPath.split("/");
    const isInCurrentFolder = parts.includes("current");

    let dateObj = null;

    if (isInCurrentFolder) {
      dateObj = new Date("9999-12-31");
    } else {
      const { dateFromPath } = Utils.extractInfoFromPath(filePath);
      if (metadata.date) {
        try {
          dateObj = new Date(metadata.date.replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"));
        } catch (error) {
          dateObj = dateFromPath;
        }
      } else {
        dateObj = dateFromPath;
      }
    }

    let htmlBody = Utils.convertMarkdownToHtml(cleanBody);
    let tags = [];
    if (metadata.tags) {
      if (Array.isArray(metadata.tags)) {
        tags = metadata.tags;
      } else if (typeof metadata.tags === "string") {
        tags = metadata.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag);
      }
    }

    // Create hash including content, title, and date so updates trigger when path/filename changes
    // Match the content repository importer without changing existing listed hashes.
    const hashPayload = content + title + (dateObj ? dateObj.getTime() : "") +
      (unlisted ? "unlisted" : "");
    const markdownHash = crypto.createHash("sha256").update(hashPayload).digest("hex");

    return {
      blogid: metadata.id || "",
      title,
      date: dateObj,
      type: tags,
      body: htmlBody,
      word_count: Utils.countWords(htmlBody),
      filename: path.basename(filePath),
      preview_image: metadata.preview_image || "",
      preview_text: Utils.getPreviewText(cleanBody),
      unlisted,
      markdown_hash: markdownHash,
    };
  }

  static extractInfoFromPath(filePath) {
    const normalizedPath = filePath.replace(/\\/g, "/");
    const parts = normalizedPath.split("/");
    let dateFromPath = null;

    for (let i = 0; i < parts.length - 3; i++) {
      const year = parts[i];
      const month = parts[i + 1];
      const day = parts[i + 2];
      if (/^\d{4}$/.test(year) && /^\d{2}$/.test(month) && /^\d{2}$/.test(day)) {
        try {
          dateFromPath = new Date(`${year}-${month}-${day}`);
          break;
        } catch (error) {}
      }
    }
    return { dateFromPath };
  }

  static generateSlug(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .replace(/-+/g, "-")
      .slice(0, 100);
  }

  static convertMarkdownToHtml(markdownContent) {
    const md = new MarkdownIt({
      html: true,
      breaks: true,
      linkify: true,
    });
    md.use(katexPlugin);
    let htmlContent = md.render(markdownContent);
    const dom = new JSDOM(htmlContent);
    const document = dom.window.document;

    // Track used slugs to handle duplicates
    const usedSlugs = new Map();

    document.querySelectorAll("h2, h3").forEach((heading) => {
      if (!heading.id) {
        const text = heading.textContent || "";
        let baseSlug = Utils.generateSlug(text);

        // If no slug can be generated from text, use a random one
        if (!baseSlug) {
          baseSlug = `heading-${Math.random().toString(36).substr(2, 9)}`;
        }

        // Check if slug is already used and append a number if needed
        let finalSlug = baseSlug;
        let counter = 1;

        if (usedSlugs.has(baseSlug)) {
          // Increment the counter for this base slug
          counter = usedSlugs.get(baseSlug) + 1;
          finalSlug = `${baseSlug}-${counter}`;
          usedSlugs.set(baseSlug, counter);
        } else {
          // First occurrence of this slug
          usedSlugs.set(baseSlug, 1);
        }

        heading.id = finalSlug;
      }
    });

    return document.body.innerHTML;
  }

  static shouldProcessFile(filePath) {
    const normalizedPath = filePath.replace(/\\/g, "/");
    const parts = normalizedPath.split("/");

    // Check if any part of the path (folder or file) starts with a dot
    if (parts.slice(0, -1).some(part => part.startsWith("."))) {
      return false;
    }

    const filename = parts[parts.length - 1];
    if (!filename.toLowerCase().endsWith(".md")) {
      return false;
    }
    return true;
  }
}

async function walkDir(dir, callback) {
  const files = await fs.readdir(dir, { withFileTypes: true });
  for (const file of files) {
    // Skip hidden files and folders (starting with ".")
    if (file.isDirectory() && file.name.startsWith(".")) {
      continue;
    }

    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      await walkDir(fullPath, callback);
    } else {
      await callback(fullPath);
    }
  }
}

async function main() {
  dotenv.config();

  if (!process.env.REDIS_URL) {
    throw new Error(
      "REDIS_URL is not set. Add it to your .env (see .env.example)."
    );
  }

  const redis = await redisConnect();

  try {
    const allPostsData = [];
    const yearStats = {};
    let totalFiles = 0;
    let totalWords = 0;

    // Start walking the current directory (or change "." to your root folder)
    await walkDir(".", async (fullPath) => {
      if (Utils.shouldProcessFile(fullPath)) {
        const postData = await Utils.processMarkdownFile(fullPath);
        if (postData) {
          allPostsData.push(postData);
          totalFiles++;
          totalWords += postData.word_count;

          if (postData.date) {
            const year = postData.date.getFullYear();
            if (!yearStats[year]) {
              yearStats[year] = { files: 0, words: 0 };
            }
            yearStats[year].files++;
            yearStats[year].words += postData.word_count;
          }
        }
      }
    });

    // Every post needs its metadata `id` — in Redis the blogid doubles as
    // the key, so a missing one would silently collide with other posts.
    const missingBlogids = allPostsData
      .filter((post) => !post.blogid)
      .map((post) => post.filename);
    if (missingBlogids.length) {
      throw new Error(
        `Missing metadata.id in: ${missingBlogids.join(", ")}`
      );
    }

    const localblogids = new Set(allPostsData.map((post) => post.blogid));
    if (allPostsData.length !== localblogids.size) {
      throw new Error("Duplicate blogid found");
    }

    // No schema setup needed — Redis keys are created on first write.
    // Snapshot what is already stored so we can skip/update/delete.
    const dbPosts = await blogs.getExistingBlogHashes();

    const deletedblogids = [...dbPosts.keys()].filter((blogid) => !localblogids.has(blogid));

    if (deletedblogids.length) {
      await blogs.deleteBlogs(deletedblogids);
      console.log(`Deleted ${deletedblogids.length} posts that no longer exist in the repository`);
    }

    for (const post of allPostsData) {
      const existing = dbPosts.get(post.blogid);

      if (existing) {
        // The post exists, now compare the hash
        if (existing.markdown_hash !== post.markdown_hash) {
          // Hashes are different, so update the post
          await blogs.upsertBlog(post, existing);
          console.log(`Updated ${post.title || ""}`);
        } else {
          // Hashes are the same, no changes needed
          console.log(`Skipping ${post.title || ""} (no changes)`);
        }
      } else {
        // The post does not exist, so insert it
        await blogs.upsertBlog(post);
        console.log(`Inserted ${post.title || ""}`);
      }
    }

    console.log(`\n=== Total Statistics ===`);
    console.log(`Total Files: ${totalFiles}`);
    console.log(`Total Words: ${totalWords}`);

    console.log(`\n=== Year Statistics ===`);
    Object.keys(yearStats)
      .sort()
      .forEach((year) => {
        console.log(`${year}: ${yearStats[year].files} files, ${yearStats[year].words} words`);
      });

    console.log(`\nProcessed ${allPostsData.length} markdown files.`);
  } finally {
    try {
      await redis.quit();
    } catch (error) {
      redis.disconnect();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
