# Researcher Guide: ChatGPT

CompanionLink reads the chat open in the participant's chatgpt.com tab, using the sign-in already in their browser, and downloads one CSV per chat to their computer. Nothing reaches you until they send the files.

Shared across every app: [dates](../technical-notes.md#dates), the
[CSV format](../technical-notes.md#csv-format), the time columns and
[what happens when an export fails](../technical-notes.md#how-each-export-works-and-when-it-stops). Give each
participant the Chrome Web Store link, their Participant ID, the From and To dates,
how to send the files, and the [participant instructions](participant-guide.md).

## Install and verify

1. Install CompanionLink from the study's Chrome Web Store link.
2. Sign in to [chatgpt.com](https://chatgpt.com) with a test account and open a chat.
3. Open **CompanionLink**, enter a test Participant ID and a short date range.
4. Click **Export Chat Log** and confirm that `P<Participant ID>.csv` downloads.

Repeat after an extension update or a major ChatGPT website change. CompanionLink reads the chat through the requests ChatGPT's own website makes, which are undocumented and can change without notice.

## What the CSV contains

One row per message, newest first. Participants export each chat they want to
share, one file per chat: Chrome names them `P040.csv`, `P040 (1).csv`, and so on.

| Column | ChatGPT value |
| --- | --- |
| `From` | `Me` for the participant, `ChatGPT` for ChatGPT |
| `Text` | The message as written; voice messages give their transcript |
| `Reaction` | `N/A` for every row |
| `Notes` | Empty; the participant's notes, if you ask for them ([Notes column](../replika/researcher-guide.md#notes-column)) |

- **Text only.** Images, files, canvas, tool use and reasoning are not exported. A message with only an attachment has empty `Text`.
- **Only the version on screen.** Edited messages and regenerated replies keep only the version the chat shows.

## Troubleshooting

Every error message ends with a code, such as `[GPT-SESSION]`; versions up to 0.5.0 show the message without one. [ChatGPT Codes](../technical-notes.md#chatgpt-codes) lists each one with what it checks and its likely cause: something the participant can fix, a temporary problem, or a change to ChatGPT's website.

| Message | What to do |
| --- | --- |
| It asks the participant to open a ChatGPT chat | Open the chat itself (address contains `/c/`), not the home page, a temporary chat or a shared link, then reopen the extension. |
| "Sign in to ChatGPT in this tab, refresh the page, then try again." | Sign in to ChatGPT in the same tab and refresh. |
| "ChatGPT has not finished its last reply in this chat..." | Wait for the reply to finish. If it stopped with an error, click Try again on the reply, then export again. |
| "ChatGPT could not find this chat..." | Open the chat from ChatGPT's sidebar. |
| "ChatGPT is limiting requests..." | Wait a few minutes and export again. |
| Any other error | Refresh the ChatGPT page and try once more. If it repeats, record the message with its code and look the code up in [ChatGPT Codes](../technical-notes.md#chatgpt-codes). A cause of Site means ChatGPT may have changed its website, and the extension may need an update. |
