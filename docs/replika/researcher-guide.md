# Researcher Guide: Replika

CompanionLink reads the participant's own Replika history, using the session their
browser already holds, and downloads one CSV to their computer. Nothing reaches you
until they send the file.

Shared across every app: [dates](../technical-notes.md#dates), the
[CSV format](../technical-notes.md#csv-format), the time columns and
[what happens when an export fails](../technical-notes.md#how-each-export-works-and-when-it-stops). This guide
covers what is specific to Replika.

## Give each participant

- the study's Chrome Web Store link;
- their Participant ID;
- the From and To dates;
- how to send the file;
- the [participant instructions](participant-guide.md).

Both dates are included, in **each participant's own computer time zone**, detected
when they click Export Chat Log — the same dates mean different absolute intervals
for participants in different zones.

## Install and verify

1. Install CompanionLink from the study's Chrome Web Store link.
2. Sign in at [my.replika.com](https://my.replika.com) with a test account and
   refresh the page.
3. Open **CompanionLink**, enter a test Participant ID and a short date range.
4. Click **Export Chat Log** and confirm that `P<Participant ID>.csv` downloads.

Repeat after an extension update or a Replika website change: CompanionLink reads
Replika through the website's own undocumented connection, which can change without
notice.

## What the CSV contains

One row per message, newest first.

| Column | Replika value |
| --- | --- |
| `From` | `Me` for the participant, `Rep` for Replika |
| `Text` | The message as written, line breaks included |
| `Reaction` | The participant's reaction, or `None` when they gave none |
| `Notes` | Empty; the participant's notes, if you ask for them ([Notes column](#notes-column)) |

- **One file per participant.** Replika has a single chat, so one export covers the
  whole date range.
- **Text only.** Images and other app data are not exported. A message that was
  only an image keeps its row with empty `Text`. Voice messages from Replika appear
  as their text (observed in testing).

## Notes column

`Notes`, the last column, is empty in every export (exports before 0.5.0 end at
`Reaction`). If you want participants' notes, tell them what to note about. The
participant instructions show them how to type notes in Excel and save a copy as
CSV UTF-8, named like `P040 notes.csv`, so they send two files: make sure your
submission method accepts both.

Excel saves each cell as it displays it, so a notes file can differ from the export
in more than `Notes`: `Timestamp_Local` and `Timestamp_Eastern` come back in the
computer's date format, often without seconds, and a `Text` cell that looks like a
number, date or formula, such as `007`, `1/2` or a message starting with `=`, can
change, and so can a note, such as `10/10`. So take every column except `Notes` from the downloaded file, and `Notes`
from the notes file row by row, after checking that both files have the same number
of rows and the same `From` in each row. If they do not, rows were moved or deleted:
match rows on `Timestamp_UTC` and `From` instead. Before the study, try this once
with a test export and your analysis scripts.

## Confirm an export worked

- The file is named `P<ID>.csv` and the extension reported a message count.
- The first row is the newest message; spot-check it against the participant's
  screen if they are with you.
- A date range with no messages gives a file with only the column names. That is a
  valid result, not a failure.

## Troubleshooting

Every error message ends with a code, such as `[REP-INIT]`; versions up to 0.5.0 show the message without one. [Replika Codes](../technical-notes.md#replika-codes) lists each one with what it checks and its likely cause: something the participant can fix, a temporary problem, or a change to Replika's website.

| Message | What to do |
| --- | --- |
| It asks the participant to open Replika | Open **my.replika.com**, not replika.com, sign in, then reopen the extension. |
| "Replika session was not captured." | Refresh the Replika tab, wait for the chat to load, then reopen the extension. |
| Any other error | Refresh the Replika page and try once more. If it repeats, record the message with its code and look the code up in [Replika Codes](../technical-notes.md#replika-codes). A cause of Site means Replika may have changed its website, and the extension may need an update. |
