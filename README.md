# CompanionLink
[![Tests](https://github.com/PengLin-Zilv/CompanionLink/actions/workflows/test.yml/badge.svg)](https://github.com/PengLin-Zilv/CompanionLink/actions/workflows/test.yml)

CompanionLink is a Chrome extension for collecting conversation data, with participants' consent, in studies of human–AI interaction. Participants use it to export their own chat history with a conversational AI app, for the dates a study sets, into one consistent CSV format. The export runs entirely in the participant's browser: nothing is sent to the researchers or to any server, and participants share the file through the study's own procedure.

Chat apps' own exports, where they exist, rarely suit research: they may cover a whole account, cannot be limited to study dates, or differ in format from app to app. CompanionLink gives every participant the same steps and every study the same columns, with each message's time in the participant's time zone and in UTC. It currently supports Replika, Kindroid, Claude, ChatGPT and Gemini; each app has its own connector, while the output format, date handling and privacy model are shared.

## Supported Apps

| App | What the participant opens | What the file contains |
| --- | --- | --- |
| Replika | [my.replika.com](https://my.replika.com) | Text messages and reactions |
| Kindroid | A one-to-one chat with their Kin on [kindroid.ai](https://kindroid.ai), plus their own Kindroid API key | Text messages |
| Claude | The chat they are sharing on [claude.ai](https://claude.ai) (one chat per file) | Text messages |
| ChatGPT | The chat they are sharing on [chatgpt.com](https://chatgpt.com) (one chat per file) | Text messages, including voice transcripts |
| Gemini | The chat they are sharing on [gemini.google.com](https://gemini.google.com) (one chat per file) | Text messages |

Images, voice recordings, attachments and other app data, such as memories or profiles, are not exported; ChatGPT voice messages give their transcript, and voice messages from Replika give their text. A message that was only an image keeps its row, with empty text.

Claude support was added in version 0.3.0, and ChatGPT and Gemini support in 0.4.0.

## Install

Participants install CompanionLink in Google Chrome on a computer, from its [Chrome Web Store page](https://chromewebstore.google.com/detail/companionlink/eopfeddgggnpngombnnabadjoaadikkh): click **Add to Chrome**, then **Add extension**.

## How A Participant Exports

1. Open the app in Chrome and sign in.
2. Open **CompanionLink** from Chrome's Extensions menu.
3. Enter the Participant ID and the From and To dates. For Kindroid, also paste the Kindroid API key.
4. Click **Export Chat Log**. The file downloads as `P<Participant ID>.csv`, for example `P040.csv`.

## Dates

- Both dates are included.
- Dates are calendar days in each participant's own computer time zone, detected automatically.
- If the To date is today, the export includes messages up to the moment the participant clicks **Export Chat Log**.

## What The File Contains

One row per message, newest first, in eight columns:

| Column | Meaning |
| --- | --- |
| `Timestamp_Local` | Time in the participant's time zone |
| `Local_Timezone` | That time zone, such as `America/Los_Angeles` |
| `Timestamp_UTC` | The exact time in UTC; use it to match messages to study events and to measure time between messages |
| `Timestamp_Eastern` | The same time in US Eastern Time |
| `From` | `Me` for the participant; `Rep`, `Kin`, `Claude`, `ChatGPT` or `Gemini` for the AI |
| `Text` | The message as written, line breaks included |
| `Reaction` | Replika's reaction, or `None`; `N/A` for the other apps (not available) |
| `Notes` | Empty, for the participant's own notes on each message |

The file opens correctly in Excel. In R, read it with `read.csv(path, fileEncoding = "UTF-8-BOM", colClasses = "character")`, which keeps every column as text, so an empty `Notes` column reads as `""`, not `NA`; in Python, open it with `open(path, encoding="utf-8-sig", newline="")`. Dates with no messages give a file with only the column names.

Participants who add notes in Excel save a copy with **File → Save As**, named with ` notes` added (such as `P040 notes.csv`) and saved as **CSV UTF-8 (Comma delimited)**; other CSV types can turn emojis and other characters into question marks. The downloaded file stays unchanged. A notes file reads with the same R and Python settings, but Excel can change the local and Eastern timestamps and some `Text` in it, so take only `Notes` from it ([how to combine the two](docs/replika/researcher-guide.md#notes-column)).

## Privacy

- The extension runs only in the participant's browser, and exports only when they click **Export Chat Log**.
- It reads the participant's own chat with their existing sign-in (Replika, Claude, ChatGPT and Gemini) or with the API key they paste (Kindroid). It never asks for a password and never saves the key. For Replika, the sign-in is picked up when the Replika page loads.
- The only output is the CSV on the participant's computer. Nothing is sent to the research team, the developers or any other server.

See the full [privacy policy](https://penglin-zilv.github.io/companion-chat-log-export-privacy/).

## Limits To Plan For

- **Website changes.** Replika, Claude, ChatGPT and Gemini are read through each app's own website, not an official API, so a website change can stop exports until the extension is updated. The extension then shows an error and saves nothing, never a partial file. Kindroid uses its official API. Every error ends with a code, such as `[GEM-TOKEN]`, that names the check that failed; versions up to 0.5.0 show the message without one. [Error Codes](docs/technical-notes.md#error-codes) gives each one's likely cause, which helps tell whether a participant needs to do something or the extension needs an update.
- **Export time.** Kindroid limits how fast data can be requested, so long histories pause and can take several minutes. Long ChatGPT and Gemini chats can also take a minute or more. Participants keep the extension window open until the file downloads.
- **One chat per file for Claude, ChatGPT and Gemini.** Participants choose which chats to share.
- **Terms and ethics.** Review each app's terms and your ethics board's requirements before using CompanionLink in a study.

## Guides

| App | For participants | For researchers |
| --- | --- | --- |
| Replika | [Participant instructions](docs/replika/participant-guide.md) | [Researcher guide](docs/replika/researcher-guide.md) |
| Kindroid | [Participant instructions](docs/kindroid/participant-guide.md) | [Researcher guide](docs/kindroid/researcher-guide.md) |
| Claude | [Participant instructions](docs/claude/participant-guide.md) | [Researcher guide](docs/claude/researcher-guide.md) |
| ChatGPT | [Participant instructions](docs/chatgpt/participant-guide.md) | [Researcher guide](docs/chatgpt/researcher-guide.md) |
| Gemini | [Participant instructions](docs/gemini/participant-guide.md) | [Researcher guide](docs/gemini/researcher-guide.md) |

## Technical Details

How each export works and when it stops, error codes, browser permissions, the exact CSV format, development and releases: [docs/technical-notes.md](docs/technical-notes.md).

## Citation

If you use CompanionLink in research, please cite it. On the repository's GitHub page, **Cite this repository** gives the citation in APA and BibTeX, from [CITATION.cff](CITATION.cff).

Cite the version your participants used, and change the version in the citation if it is not the latest. Chrome updates the extension automatically, so note the version when you collect data: it is listed under CompanionLink's **Details** in `chrome://extensions`. The [version table](docs/technical-notes.md#versioning-and-releases) shows how the CSV differs between versions.

## Contributing

Bug reports, fixes and documentation changes are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) says what to include in a report, how to run the tests and what a pull request needs. Keep participants' data, such as chats, exported files, Participant IDs and sign-in values, out of issues and pull requests.

## Disclaimer

CompanionLink is an independent project. It is not affiliated with, endorsed by or sponsored by the makers of Replika, Kindroid, Claude (Anthropic), ChatGPT (OpenAI), Gemini (Google) or any other app it works with. These names are used only to identify the apps CompanionLink works with, and the trademarks belong to their owners.

## License

Copyright (C) 2026 Peng Lin

CompanionLink is licensed under the GNU General Public License, version 3 only (GPL-3.0-only). See [LICENSE](LICENSE).
