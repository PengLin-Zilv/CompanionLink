import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// GitHub's "Cite this repository" reads CITATION.cff, so a title or abstract that no
// longer matches the README is what researchers cite. The README is the source:
// CITATION.cff repeats its title and its first paragraph. The name before the colon
// is the manifest's, which Chrome and the Chrome Web Store show.
test("CITATION.cff repeats the README's title and first paragraph", async () => {
  const readme = await readText("README.md");
  const citation = await readText("CITATION.cff");
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));

  const title = readme.match(/^# (.+)$/m)?.[1];
  assert.ok(title?.startsWith(`${manifest.name}: `), "the README's title must start with the manifest's name and a colon");
  // Unquoted, the colon makes the title invalid YAML, and Cite this repository breaks.
  const citedTitles = [...citation.matchAll(/^title: "([^"\\]+)"$/gm)].map((match) => match[1]);
  assert.deepEqual(citedTitles, [title], "CITATION.cff must have one double-quoted title line matching the README's title");

  // The first paragraph is the first block after the title and badge.
  const paragraph = readme.split(/\n[ \t]*\n/).find((block) => !/^(#|\[!\[)/.test(block))
    ?.replace(/\s+/g, " ").trim();
  assert.ok(paragraph, "README.md needs a first paragraph after its title");
  // A ">-" block joins its lines with spaces.
  const abstract = citation.match(/^abstract: >-\n((?: {2}\S.*\n)+)/m)?.[1].replace(/\s+/g, " ").trim();
  assert.equal(abstract, paragraph, "CITATION.cff's abstract, a >- block, must repeat the README's first paragraph as plain text");
});

// A checkout with Windows line endings reads the same.
async function readText(path) {
  return (await readFile(path, "utf8")).replaceAll("\r\n", "\n");
}
