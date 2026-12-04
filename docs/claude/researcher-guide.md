# Researcher Guide: Claude

CompanionLink reads the chat open in the participant's claude.ai tab, using the sign-in already in their browser, and downloads one CSV per chat to their computer. Nothing reaches you until they send the files.

Shared across every app: [dates](../technical-notes.md#dates), the
[CSV format](../technical-notes.md#csv-format), the time columns and
[what happens when an export fails](../technical-notes.md#how-each-export-works-and-when-it-stops). Give each
participant the Chrome Web Store link, their Participant ID, the From and To dates,
how to send the files, and the [participant instructions](participant-guide.md).

## Install and verify

1. Install CompanionLink from the study's Chrome Web Store link.
2. Sign in to [claude.ai](https://claude.ai) with a test account and open a chat.
3. Open **CompanionLink**, enter a test Participant ID and a short date range.
4. Click **Export Chat Log** and confirm that `P<Participant ID>.csv` downloads.

Repeat after an extension update or a major Claude website change. CompanionLink reads the chat through the requests Claude's own website makes, which are undocumented and can change without notice.

## What the CSV contains

One row per message, newest first. Participants export each chat they want to
share, one file per chat: Chrome names them `P040.csv`, `P040 (1).csv`, and so on.

| Column | Claude value |
| --- | --- |
| `From` | `Me` for the participant, `Claude` for Claude |
| `Text` | The text of the message, line breaks included |
| `Reaction` | `N/A` for every row: Claude's thumbs up/down ratings are not exported |
| `Notes` | Empty; the participant's notes, if you ask for them ([Notes column](../replika/researcher-guide.md#notes-column)) |

- **Text only.** Files and images the participant attached, artifacts, web searches and other tool use, citation links, and Claude's thinking are not exported. A message with only an attachment has empty `Text`.
- **Edited messages and regenerated replies.** Claude keeps the older versions, but the file has only the version the chat currently shows.
- **Each message counts by its own time.** A chat begun before the From date contributes its messages from inside the dates.
- **A reply's time is when Claude finished it.** The gap between a `Me` row and the next `Claude` row includes the time Claude took to write.
- **A reply ended with Claude's Stop button** is exported as far as it got, with no marker.
- **Chats inside a Claude Project** export the same way.

## Troubleshooting

Every error message ends with a code, such as `[CLA-ORGS-401]`; versions up to 0.5.0 show the message without one. [Claude Codes](../technical-notes.md#claude-codes) lists each one with what it checks and its likely cause: something the participant can fix, a temporary problem, or a change to Claude's website.

| Message | What to do |
| --- | --- |
| It asks the participant to open a Claude chat | Open the chat itself (address `claude.ai/chat/...`), not a new chat, the chat list, a project page or a shared link, then reopen the extension. |
| "Sign in to Claude in this tab, refresh the page, then try again." | Sign in to Claude in the same tab and refresh. |
| "Claude has not finished its last reply in this chat..." | Wait for the reply to finish. If it stopped with an error, click Retry in Claude, then export again. |
| "Claude could not find this chat..." | Open the chat from Claude's sidebar. The participant may be signed in to a different account, or the chat was deleted. |
| "Claude is limiting requests..." | Wait a few minutes and export again. |
| Any other error | Refresh the Claude page and try once more. If it repeats, record the message with its code and look the code up in [Claude Codes](../technical-notes.md#claude-codes). A cause of Site means Claude may have changed its website, and the extension may need an update. |
