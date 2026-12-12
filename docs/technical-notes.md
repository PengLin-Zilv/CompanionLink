# Technical Notes

Details behind the [README](../README.md): date boundaries, the exact CSV format,
lab-specific defaults, how each export works and when it stops, browser permissions,
development and releases.

## Dates

Both dates are required and included in the export. The extension automatically uses the computer's time zone when **Export Chat Log** is clicked. No manual time-zone selection is needed.

- The From date begins at its first local instant, normally midnight (or later if daylight saving time skips midnight).
- A past To date includes the complete day.
- If the To date is today, messages are included through the time the participant clicks **Export Chat Log**.
- Future To dates and reversed date ranges are rejected.

The selected dates are used only during the export and are not added to the CSV. The same detected time zone is used for date filtering and local timestamps throughout the export.

## CSV Format

The Participant ID determines the filename:

```text
040  -> P040.csv
P040 -> P040.csv
p040 -> P040.csv
```

The CSV header is:

```csv
Timestamp_Local,Local_Timezone,Timestamp_UTC,Timestamp_Eastern,From,Text,Reaction,Notes
```

| Column | Format |
| --- | --- |
| `Timestamp_Local` | Message time in the computer's detected time zone, `YYYY-MM-DD HH:mm:ss` |
| `Local_Timezone` | Detected time-zone name, such as `America/Los_Angeles` |
| `Timestamp_UTC` | Message instant in UTC, `YYYY-MM-DDTHH:mm:ss.sssZ` |
| `Timestamp_Eastern` | Message time in `America/New_York`, `YYYY-MM-DD HH:mm:ss` |

UTC is the reference for matching messages to study prompts and calculating elapsed time. Local and Eastern timestamps apply the time-zone rules at each message's date, including daylight saving time. Repeated local clock times remain distinguishable by UTC.

The detected time zone reflects the computer setting at export, not the participant's historical location. Travel or changed settings cannot be reconstructed from message timestamps alone.

Replika: Replika messages use `Rep` and participant messages use `Me`; missing reactions use `None`; voice messages from Replika give their text (observed in testing); rows are ordered newest to oldest.

Kindroid uses the same columns and order: participant messages use `Me` and the Kin's use `Kin`; Reaction is `N/A`, because Kindroid's API returns no reactions (`None` would claim none was given). Rows whose Text starts with `<<ERROR>>` are Kindroid server-error replies stored in the chat history (observed, not documented), not the Kin's words.

Claude also uses the same columns and order: participant messages use `Me` and Claude's use `Claude`; Reaction is `N/A`. One file holds one chat, the chat open in the tab, and only the versions shown on screen: older versions left by edits and regenerated replies are not exported. Text is the message's text blocks as written: adjacent blocks (a cited sentence split across blocks) join directly, and text resuming after any other block, such as a tool call, starts a new paragraph. A reply's time is when Claude finished it.

ChatGPT uses the same columns and order: participant messages use `Me` and ChatGPT's use `ChatGPT`; Reaction is `N/A`. One file holds one chat, only the versions shown on screen. Text is the message's text and voice transcripts; images, files, canvas, tool use and reasoning are left out.

Gemini uses the same columns: the AI's messages use `Gemini`, and Reaction is `N/A`. A prompt and its reply are one turn with one time, so each turn gives two rows with the same timestamps, the reply above the prompt. Cards in a reply stay in Text as placeholder links.

Every platform ends each row with `Notes`, empty in every row and present in a file with only the column names, for participants to fill in after export, one cell per message. It was added in 0.5.0 after the other columns, which keep their order: scripts that select columns by name still work, and scripts that expect seven columns need updating.

On every platform, dates with no messages give a file with only the column names. That is a successful export, not a failure.

A file saved from Excel as CSV UTF-8 (Comma delimited) is still UTF-8, so the README's R and Python settings read it; both accept a file with or without a byte order mark. Excel's other CSV types write the computer's legacy encoding instead: characters outside it, such as emojis, are lost, and accented letters are written in a form the README's settings cannot read: Python stops with a decoding error, and R may stop reading at the first line that contains one, with only a warning. Check that a notes file has as many rows as its download. Excel writes each cell as it displays it, which changes the local and Eastern timestamps and some text; the [Replika researcher guide](replika/researcher-guide.md#notes-column) lists what to expect. Excel also opens and saves CSV files with the computer's list separator: where that is a semicolon, as in much of continental Europe, the file does not split into columns when opened, and a file saved there uses semicolons.

## Lab-Specific Defaults

CompanionLink has no settings: one Chrome Web Store build gives every study the same file name pattern, columns and values. Some of these, such as the file name and `Timestamp_Eastern`, follow the developers' own lab setup and may not suit another study; adjust for them in analysis rather than in the extension.

**File name.** The extension drops a trailing `.csv` and one leading `P` or `p` from the Participant ID, then adds `P`; the rest may contain only letters, numbers, `_` and `-`. So an ID that starts with another letter gains a `P`, and one whose own first letter is a `p` gets a capital `P`:

```text
S12     -> PS12.csv
pilot01 -> Pilot01.csv
```

To keep file names predictable, give participants IDs made of numbers, or of `P` and numbers. Files can also be renamed after collection: the name is the only place the ID appears.

**`Timestamp_Eastern`.** It is always in `America/New_York`, because the developers' lab works in US Eastern Time. It holds nothing `Timestamp_UTC` does not, so other labs can ignore or drop it and convert `Timestamp_UTC` to any time zone. For example, to `Europe/London` in R, with the file read using the README's settings:

```r
utc <- as.POSIXct(d$Timestamp_UTC, tz = "UTC", format = "%Y-%m-%dT%H:%M:%OS")
d$Timestamp_London <- format(utc, format = "%Y-%m-%d %H:%M:%S", tz = "Europe/London")
```

In Python 3.11 or newer, for each row from `csv.DictReader`, after `from datetime import datetime` and `from zoneinfo import ZoneInfo` (on Windows, also install the `tzdata` package):

```python
row["Timestamp_London"] = datetime.fromisoformat(row["Timestamp_UTC"]).astimezone(ZoneInfo("Europe/London")).strftime("%Y-%m-%d %H:%M:%S")
```

Both give the extension's own `YYYY-MM-DD HH:mm:ss` format and follow daylight saving time.

**Fixed values.** The `From` labels and `Reaction` values are the same in every study ([CSV Format](#csv-format)). Recode them in analysis if a study uses other names.

**Row order.** Rows are newest first. For oldest first, reverse the rows, with `d <- d[rev(seq_len(nrow(d))), ]` in R or `rows.reverse()` in Python, rather than sorting by time: a Gemini prompt and its reply share one time.

**Changing the extension.** Under its license, GPL-3.0-only, a lab may fork CompanionLink. The file name rule, the columns and the Eastern time zone are in `extension/csvWriter.js`; each app's `From` and `Reaction` values are in its client, such as `extension/kindroidClient.js`. The golden files in `tests/` must change with them. A modified build must say that it was modified (GPL-3.0, section 5) and cannot use CompanionLink's Chrome Web Store listing; if you publish it, give it its own name so participants and citations do not mistake it for CompanionLink. To propose a change to CompanionLink itself, open an issue first: it would be a breaking change to the CSV ([Versioning And Releases](#versioning-and-releases)).

## How Each Export Works And When It Stops

On every platform, a failed export downloads nothing: there is never a partial CSV.
The form becomes available again so the participant can retry from the beginning;
there is no automatic retry or resume. Closing the extension window stops the export.

### Replika

The extension connects to Replika's WebSocket (`wss://ws.replika.ai/v17`) with the
session captured from the page, then requests history in pages of up to 1,000
messages, newest page first. Repeated message IDs are skipped. The export ends when
a page has no new messages or reaches messages older than the From date.

It stops with an error if the connection fails or closes early, Replika sends an
error event, a history page or a message in it is malformed, or a wait for Replika's
next response reaches 30 seconds. The timeout applies to each wait, not the whole
export; unrelated server events do not extend it, and non-JSON frames are ignored
without resetting it.

### Kindroid

The extension calls Kindroid's documented endpoint
(`https://api.kindroid.ai/v1/get-chat-messages`) with the participant's API key. It
first requests one message, which rejects a wrong key or an empty chat, then pages
forward from the From date in pages of 100.

It stops with an error on an HTTP error, a network failure, a request that takes over
60 seconds, a chat with no messages, an unreadable or malformed page, messages out of
order or before the From date, or a page with no new messages.

Kindroid allows 10 requests per 30 seconds and 600 per day per account, and sends no
retry hint. Before each request the extension waits until the request nine back ended
over 31 seconds ago, so exports of more than about 800 messages in the selected dates
pause for up to about 30 seconds after every 9 requests. An HTTP 429 shows "Kindroid
is limiting requests..." and makes the next attempt in the same popup wait out the
window. Responses are fetched with `cache: "no-store"`, so Chrome does not cache chat
text.

### Claude

The extension reads claude.ai's own web API, which is undocumented, by running each
request inside the participant's claude.ai tab. It asks for the account's
organizations, then for the chat in each organization in turn, treating a 4xx other
than 401 and 429 as the chat not being in that organization.

It stops with an error if the extension cannot run in the tab; on any error from the
organization list (a 401 or 403 there means signed out); on a 401, 429 or 5xx for the
chat; on a network failure, a request that takes over 60 seconds or a response that
is not JSON; on a response not in the expected shape; on a chat no organization has;
on a broken or looping branch; or on a message without a time zone.

It also stops when a message hangs below the visible branch's last message, because
exporting would drop the participant's newest message. This happens while Claude is
still replying, and may happen after a failed or interrupted reply; the extension
cannot tell the two apart. A reply ended with Claude's Stop button is exported as far
as it got. The time of every message on the visible branch is checked; ID, sender and
content are checked only for messages in the selected dates. Responses are fetched
with `cache: "no-store"`.

### ChatGPT

One function runs inside the participant's chatgpt.com tab. It gets the account's access
token from the site's session endpoint and reads the chat through chatgpt.com's own
undocumented web API, newest first, paging back until it passes the From date. It stops
with an error on any failed request, an unexpected response, a reply still being
written, or a kind of message it does not know.

### Gemini

One function runs inside the participant's gemini.google.com tab. It reads the page's
request token and sends the page's own chat-history request, 10 turns per request, one
second apart, newest first, until it passes the From date. It stops with an error on any
failed request, an unexpected response, a reply still being written, or a reply it
cannot read.

## Privacy And Browser Permissions

The extension uses the participant's active Replika web session, the Kindroid API key the participant pastes, or the Claude, ChatGPT or Gemini sign-in already in their browser, locally in Chrome to request their chat history. For Claude, requests run inside the participant's claude.ai tab, so the browser attaches the sign-in; the extension never reads it. For ChatGPT and Gemini, requests also run inside the participant's tab, using the token the site's own requests use. The token stays inside the tab and goes only to the same site; only the chat's messages or an error code leave the tab.

The extension does not:

- ask for or store a Replika password;
- persist Replika authentication or session values;
- store the Kindroid API key; it is cleared from the form when each export ends;
- write authentication tokens, device IDs, account IDs, chat IDs, email addresses, or profile data to the CSV;
- transmit the exported chat log to the developers or another server.

The only output is a CSV downloaded to the participant's computer.

Automatic session capture and access to the page bridge are limited to
`https://my.replika.com/*`, the supported Replika chat site. The Replika export
rejects other sites before injecting its content script or requesting a session.

- `activeTab` permits reading the active tab's URL when the extension is opened.
- `scripting`, together with that temporary access, lets the popup ensure its
  content script is installed on the supported chat tab.

No explicit `host_permissions` are requested. This does not mean zero site
access: the manifest still declares a content script on the chat site to capture
the session at page load. Export connects to `wss://ws.replika.ai/v17` only after
submission; the WebSocket endpoint is not a supported browser tab.

Kindroid adds no permission. `activeTab` exposes the chat's address, which contains
the chat ID, and Kindroid's API (`https://api.kindroid.ai/v1/get-chat-messages`)
accepts requests from the extension page without host permissions. No script runs
on Kindroid's pages.

Claude adds no permission either. On a Claude chat, the temporary access that
`activeTab` grants when the extension is opened lets `scripting` run the request
function in that tab, in the extension's isolated world, only after **Export Chat
Log** is clicked. No script runs on claude.ai at page load.

ChatGPT and Gemini add no permission either. They use the same `activeTab` and
`scripting` access as Claude, on a chatgpt.com or gemini.google.com chat, only after
**Export Chat Log** is clicked. No script runs on those sites at page load.

## Development

The extension uses plain JavaScript, HTML, CSS, and Chrome Manifest V3. It has no runtime package dependencies. The tests require Node.js 22.6 or newer.

To load a local build:

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the repository's `extension` folder.
5. Refresh any open my.replika.com tab before testing.

Run the automated test suite:

```powershell
npm test
```

The tests cover:

- Participant ID filename normalization;
- CSV mapping and escaping;
- local date boundaries, fractional UTC offsets, and daylight-saving changes;
- UTC, local, and Eastern timestamp conversion;
- Replika v17 event sequencing and history pagination;
- Kindroid paging, validation, error messages, request pacing and cache mode;
- Claude chat-page matching, organization lookup, the visible branch, validation, text joining, error messages and the in-tab request;
- ChatGPT and Gemini chat-page matching, paging, validation and error messages;
- study-window filtering;
- extension files, permissions, and participant-facing copy;
- `CITATION.cff`'s title, abstract and version, which repeat the README's and the manifest's;
- the README's sample output, which must be what a Replika export writes for its messages;
- platform detection when the popup opens;
- popup submission through CSV download with simulated browser/network boundaries in multiple time zones, with byte-exact golden files for Replika, Kindroid, Claude, ChatGPT and Gemini.

A complete release check also requires manual exports from an authenticated Replika web account, a Kindroid account, a Claude account, a ChatGPT account and a Gemini account. When the CSV columns change, it also opens one export per platform, and one with only the column names, in Excel and confirms the columns are as documented.

```text
extension/     Chrome extension source
tests/         Automated tests
docs/replika/  Replika guides and visual workflow
docs/kindroid/ Kindroid guides
docs/claude/   Claude guides
docs/chatgpt/  ChatGPT guides
docs/gemini/   Gemini guides
```

## Versioning And Releases

`extension/manifest.json` holds the version Chrome and the Chrome Web Store read; `package.json` and `CITATION.cff` mirror it. Change all three together, and set `date-released` in `CITATION.cff` to the upload date — tests assert the versions match.

Chrome accepts one to four dot-separated integers between 0 and 65535, without leading zeros. Semantic-versioning pre-release suffixes such as `0.2.0-rc1` are invalid in a manifest; use the optional `version_name` field for a display label instead.

The Web Store rejects an upload whose version is not higher than the published one, and a version cannot be reused or rolled back. Every re-upload needs a new version, including a one-line fix.

While the major version is `0`, the CSV schema is not frozen, and a breaking change raises the minor version rather than the major version.

| Version | Meaning |
| --- | --- |
| `0.1.0` | First unlisted Chrome Web Store upload (Replika) |
| `0.1.x` | Fixes after an upload, however small |
| `0.2.0` | Kindroid support |
| `0.2.1` | Rewords the Kindroid privacy note |
| `0.3.0` | Claude support: the chat open in the tab, same eight-column CSV |
| `0.4.0` | ChatGPT and Gemini support; the CSV drops the `ID` column and has seven columns |
| `0.5.0` | The CSV adds an empty `Notes` column after `Reaction`, for participants' notes: eight columns, without `ID` |
| later `0.x.0` | Each further platform, feature or CSV column change |
| `1.0.0` | CSV schema frozen for a running study |

Tag every uploaded build so the published package maps to a commit:

```powershell
git tag -a v0.1.0 -m "First Chrome Web Store upload"
git push --tags
```
