// CSV column count, by the brief's scanner, taken to the letter.
//
// For each input line (lines end at LF and nowhere else), print the number
// of fields on that line, one plain decimal integer per line.
//
// The scanner: a double-quote toggles the "inside quotes" flag wherever it
// stands, except that a double-quote immediately followed by another
// double-quote while inside quotes consumes both as one literal quote and
// leaves the flag on. A comma while the flag is off ends the current field
// and starts the next. Nothing else means anything: backslashes, single
// quotes, semicolons, tabs, blanks and look-alike commas/quotes from other
// scripts are ordinary characters.
//
// The scan runs over raw bytes. The input is valid UTF-8, and the three
// bytes that matter (LF 0x0A, quote 0x22, comma 0x2C) are ASCII, so they
// can never appear inside a multi-byte UTF-8 sequence; every other byte --
// BOM, NUL, control characters, emoji -- is inert. The flag resets at each
// LF, an empty line has one field, and the trailing LF that ends the last
// line does not start a further line.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const QUOTE = 0x22;
const COMMA = 0x2c;

function countFields(data: Buffer): string {
  const answers: string[] = [];
  let fields = 1;
  let insideQuotes = false;
  let currentLineHasBytes = false;

  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    if (byte === LF) {
      answers.push(String(fields));
      fields = 1;
      insideQuotes = false;
      currentLineHasBytes = false;
    } else if (byte === QUOTE) {
      currentLineHasBytes = true;
      if (insideQuotes && data[i + 1] === QUOTE) {
        // Doubled quote inside quotes: one literal quote, flag stays on.
        // The pair can never straddle a line end, since the next byte
        // being a quote means it is not the LF that ends the line.
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else {
      currentLineHasBytes = true;
      if (byte === COMMA && !insideQuotes) fields++;
    }
  }

  // The brief guarantees a trailing LF, so this only fires on a final
  // unterminated line, which is still one line with its fields.
  if (currentLineHasBytes) answers.push(String(fields));

  return answers.length === 0 ? "" : answers.join("\n") + "\n";
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  // The input directory holds exactly one .in file; sorting keeps the
  // choice deterministic even if something else ever lands beside it.
  const inputName = readdirSync(inputDir)
    .sort()
    .find((name) => name.endsWith(".in"));
  if (!inputName) throw new Error("no .in file in the input directory");
  const data = readFileSync(join(inputDir, inputName));
  const outputName = inputName.slice(0, -".in".length) + ".out";
  writeFileSync(join(outputDir, outputName), countFields(data));
}

main();
