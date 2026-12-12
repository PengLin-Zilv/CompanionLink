# Researcher Guide: Gemini

CompanionLink reads the chat open in the participant's gemini.google.com tab, using the Google sign-in already in their browser, and downloads one CSV per chat to their computer. Nothing reaches you until they send the files.

Shared across every app: [dates](../technical-notes.md#dates), the
[CSV format](../technical-notes.md#csv-format), the time columns and
[what happens when an export fails](../technical-notes.md#how-each-export-works-and-when-it-stops). Give each
participant the Chrome Web Store link, their Participant ID, the From and To dates,
how to send the files, and the [participant instructions](participant-guide.md).

## Install and verify

1. Install CompanionLink from the study's Chrome Web Store link.
2. Sign in to [gemini.google.com](https://gemini.google.com) with a test account and open a chat.
3. Open **CompanionLink**, enter a test Participant ID and a short date range.
4. Click **Export Chat Log** and confirm that `P<Participant ID>.csv` downloads.

Repeat after an extension update or a major Gemini website change. CompanionLink reads the chat through the requests Gemini's own website makes, which are undocumented and can change without notice.

## What the CSV contains

One row per message, newest first. Participants export each chat they want to
share, one file per chat: Chrome names them `P040.csv`, `P040 (1).csv`, and so on.

| Column | Gemini value |
| --- | --- |
| `From` | `Me` for the participant, `Gemini` for Gemini |
| `Text` | The message as written |
| `Reaction` | `N/A` for every row |
| `Notes` | Empty; the participant's notes, if you ask for them ([Notes column](../replika/researcher-guide.md#notes-column)) |

- **A prompt and its reply share one time.** Both rows have the same timestamps, with the reply directly above its prompt.
- **Text only.** Uploaded files and images are not exported. Cards in a reply (products, maps, images and similar) appear as placeholder links.
- **Only the draft on screen.** Regenerated replies keep only the draft the chat shows.

## Troubleshooting

Every error message ends with a code, such as `[GEM-TOKEN]`; versions up to 0.5.0 show the message without one. [Gemini Codes](../technical-notes.md#gemini-codes) lists each one with what it checks and its likely cause: something the participant can fix, a temporary problem, or a change to Gemini's website.

| Message | What to do |
| --- | --- |
| It asks the participant to open a Gemini chat | Open the chat itself from the list on the left, then reopen the extension. |
| "Sign in to Gemini in this tab, refresh the page, then try again." | Sign in to Gemini in the same tab and refresh. |
| "Gemini has not finished its last reply in this chat..." | Wait for the reply to finish. If it stopped, regenerate it in Gemini, then export again. |
| "Gemini is limiting requests..." | Wait a few minutes and export again. |
| Any other error | Refresh the Gemini page and try once more. If it repeats, record the message with its code and look the code up in [Gemini Codes](../technical-notes.md#gemini-codes). A cause of Site means Gemini may have changed its website, and the extension may need an update. |
