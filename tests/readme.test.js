import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { buildCsv, messagesToRows } from "../extension/csvWriter.js";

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

// The README's Sample Output must be exactly what a Replika export writes. The test
// rebuilds the Replika history from the sample's UTC times, senders, texts and
// reactions, runs it through messagesToRows and buildCsv, the code a Replika export
// uses, and compares the result with the sample. A wrong time, quote, column, label or
// order fails, and so does the sample after any change to the CSV format. Only the
// byte order mark and the CRLF line endings, which a code block cannot show, are set aside.
test("the README's sample output is exactly what a Replika export writes", async () => {
  const readme = await readText("README.md");
  const section = readme.split(/^## /m).find((part) => part.startsWith("Sample Output\n"));
  const sample = section?.match(/^```csv\n([\s\S]*?)^```$/m)?.[1];
  assert.ok(sample, "README.md needs a csv code block under ## Sample Output");

  const [header, ...cells] = parseCsv(sample);
  const rows = cells.map((row) => Object.fromEntries(header.map((column, index) => [column, row[index]])));
  assert.ok(rows.length > 0, "the sample needs at least one message");
  const timeZones = [...new Set(rows.map((row) => row.Local_Timezone))];
  assert.equal(timeZones.length, 1, "every row in a file has the same Local_Timezone");
  const instants = rows.map((row) => Date.parse(row.Timestamp_UTC));
  assert.deepEqual(instants, instants.toSorted((a, b) => b - a), "rows are newest first");

  const nature = { Me: "Customer", Rep: "Robot" };
  // Replika sends a history page oldest first. Its reaction names are undocumented, so
  // the sample gives none, and the export writes None.
  const messages = rows.toReversed().map((row, index) => {
    assert.ok(Object.hasOwn(nature, row.From), `From is Me or Rep in a Replika export, not ${row.From}`);
    assert.equal(row.Reaction, "None", "the sample uses no reaction, since Replika's reaction names are undocumented");
    return { id: `m${index}`, meta: { timestamp: row.Timestamp_UTC, nature: nature[row.From] }, content: { text: row.Text } };
  });

  const written = buildCsv(messagesToRows({ payload: { messages, message_reactions: [] } }, timeZones[0]));
  assert.equal(written.replace(/^﻿/, "").replaceAll("\r\n", "\n"), sample);
});

// A checkout with Windows line endings reads the same.
async function readText(path) {
  return (await readFile(path, "utf8")).replaceAll("\r\n", "\n");
}

// Splits CSV text that ends with a line break into rows of cells. A quoted cell may
// hold commas, line breaks and doubled quotes.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted && char === "\"" && text[index + 1] === "\"") {
      cell += "\"";
      index += 1;
    } else if (char === "\"") {
      quoted = !quoted;
    } else if (!quoted && char === ",") {
      row.push(cell);
      cell = "";
    } else if (!quoted && char === "\n") {
      rows.push([...row, cell]);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  return rows;
}
