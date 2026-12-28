import assert from "node:assert/strict";
import test from "node:test";
import { parseBlocks, parseInline, safeUrl } from "./newsMarkdown.js";

test("parses existing plain prose and inline formatting", () => {
  const blocks = parseBlocks("First paragraph.\n\n## A subheading\n\n> A quote\n\n**bold** and *italic*");
  assert.deepEqual(blocks.map((block) => block.type), ["p", "h2", "quote", "p"]);
  assert.deepEqual(parseInline("**bold**")[0], { t: "strong", c: [{ t: "text", v: "bold" }] });
});

test("parses inline media, action buttons, lists, and dividers", () => {
  const blocks = parseBlocks([
    "![Campus view](https://images.example/photo.jpg \"Main gate\")",
    "[Read more](https://example.com){button}",
    "- First\n- Second",
    "1. One\n2. Two",
    "---",
  ].join("\n\n"));
  assert.deepEqual(blocks.map((block) => block.type), ["image", "button", "ul", "ol", "hr"]);
  assert.equal(blocks[0].caption, "Main gate");
});

test("only permits safe web and same-site URLs in rendered content", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("//outside.example/image.png", { image: true }), null);
  assert.equal(safeUrl("/news/story"), "/news/story");
  assert.equal(safeUrl("https://images.example/photo.jpg", { image: true }), "https://images.example/photo.jpg");
});
