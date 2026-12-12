# Technical Notes

Details behind the [README](../README.md): date boundaries, the exact CSV format, how
each export works and when it stops, error codes, browser permissions, development and
releases.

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

## How Each Export Works And When It Stops

On every platform, a failed export downloads nothing: there is never a partial CSV.
The form becomes available again so the participant can retry from the beginning;
there is no automatic retry or resume. Closing the extension window stops the export.
[Error Codes](#error-codes) lists every check that stops one, with its likely cause.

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
is limiting requests..." (`KIN-429`) and makes the next attempt in the same popup wait out the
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

## Error Codes

Every error the extension shows ends with a code in square brackets, such as
`[GEM-TOKEN]`. The code names the platform and the check that failed, so one pasted
message says which step stopped the export, even where several checks share the same
words. A code never contains data, and neither does a message: the only value ever
filled in is an HTTP status from 100 to 599, and anything else shows as "unknown".
Versions up to 0.5.0 show messages without codes.

The first part of a code says where the check runs: `FORM` for the extension window's
own checks before an export starts, then `REP` (Replika), `KIN` (Kindroid), `CLA`
(Claude), `GPT` (ChatGPT) and `GEM` (Gemini). A code ending in `INTERNAL` is an error
that no check names.

The Cause column gives the likely cause:

| Cause | Meaning |
| --- | --- |
| Participant | The participant can fix it by doing what the message says: sign in, open the right page, wait for a reply, or correct the form. |
| Temporary | A network failure, a timeout, an outage, or the app limiting or failing requests. Trying again later usually works. |
| Site | The site changed: the app answered, but not in the form the extension expects. The extension needs an update. Report it as [CONTRIBUTING](../CONTRIBUTING.md#reporting-a-broken-export) describes. |
| Either | The participant's state or a site change. If it repeats after the participant has done what the message says, treat it as Site. |
| Bug | Should not happen. Open an issue as [CONTRIBUTING](../CONTRIBUTING.md#reporting-a-broken-export) describes. |

When a participant sends a code, its cause says what to do next:

- **Participant**: walk them through what the message says, once.
- **Temporary**: ask them to try again later that day.
- **Either**: ask whether they already did what the message says. If they did, treat it as Site.
- **Site** or **Bug**: stop asking them to try again. Look for the code in the
  repository's open issues; if no issue has it, report it as
  [CONTRIBUTING](../CONTRIBUTING.md#reporting-a-broken-export) describes. The same Site
  code from several participants confirms that the site changed.

The What to inspect column is for a maintainer reproducing the failure on their own
account. Never ask a participant for network responses, HAR files or console logs: they
hold the participant's messages and sign-in values.

A message that suggests a fix or asks for a retry ends with a line that says what to do
if it repeats, so a participant tries once more and then reports it. After a sign-in or a
refresh, the line is "If this repeats while you are signed in, send this message to the
research team."; after any other fix or a plain retry, "If this repeats, send this
message to the research team." A rate limit has neither: the message says how long to
wait, and waiting works.

`extension/errors.js` holds every code and its message. The tables below list the codes
in the same order, and `tests/errorCodes.test.js` fails if the two differ.

### Form Codes

Checked when the window opens or when **Export Chat Log** is clicked, before any request.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `FORM-PAGE` | The tab is not a page the extension exports from | Either | The tab's address, against the researcher guide. On a chat page that should work, the app may have changed its addresses. |
| `FORM-ID` | The Participant ID has a character other than a letter, a number, `_` or `-` | Participant | The ID as typed. |
| `FORM-FROM-MISSING`, `FORM-TO-MISSING` | A date is empty | Participant | The date fields. |
| `FORM-FROM-INVALID`, `FORM-TO-INVALID` | A date is not a real date in the date field's format | Participant | The date fields. |
| `FORM-DATE-ORDER` | The From date is after the To date | Participant | The date fields. |
| `FORM-DATE-FUTURE` | The To date is after today in the computer's time zone | Participant | The computer's date and time zone. |
| `FORM-KEY` | The Kindroid key is empty, does not start with `kn_`, or has a space or an invisible character | Participant | Whether the whole key was pasted. If Kindroid keys no longer start with `kn_`, the check needs an update. |
| `FORM-INTERNAL` | An error in the window's checks that no code names | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

### Replika Codes

The extension connects to `wss://ws.replika.ai/v17` with the session the page sent,
repeats the page's setup events, then asks for history.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `REP-TAB` | Chrome reports no active tab when the export starts | Bug | The Chrome version. |
| `REP-PAGE` | The tab is no longer on my.replika.com when **Export Chat Log** is clicked | Participant | The tab's address. |
| `REP-BRIDGE` | The extension's script in the page does not answer | Participant | A tab opened before the extension was installed or updated needs a refresh. If it repeats after one, errors for CompanionLink in `chrome://extensions`. |
| `REP-INIT` | No session was captured from the page's own connection | Either | Whether the participant was signed in and the chat had loaded. If so, whether the page still connects to `wss://ws.replika.ai/v17` and sends an `init` event first whose `auth` has `user_id`, `auth_token` and `device_id` as text: `pageBridge.js` passes on nothing else. |
| `REP-INIT-FORMAT` | The captured session is not JSON with an `auth` object | Bug | Should not happen: `pageBridge.js` passes on only an `init` with those three `auth` fields, so how `contentScript.js` and `v17Client.js` handle the captured session. |
| `REP-USER-ID` | The session's user ID is not hexadecimal, so the chat ID cannot be worked out from it | Site | The form of the user ID, and the chat ID in the page's own history requests. |
| `REP-WEBSOCKET` | The browser has no WebSocket | Bug | The Chrome version. |
| `REP-TIMEOUT-OPEN`, `REP-TIMEOUT-INIT`, `REP-TIMEOUT-CHAT-SCREEN`, `REP-TIMEOUT-APP-STARTED`, `REP-TIMEOUT-APP-FOREGROUND`, `REP-TIMEOUT-HISTORY` | The connection did not open within 30 seconds, or no answer came within 30 seconds after sending `init`, `chat_screen`, `application_started`, `app_foreground` or a history request | Temporary | The step in the code. The same step every time means Replika no longer answers that event: compare with the events the page sends. |
| `REP-ERROR-SETUP` | Replika sent an `error` event before the first history request | Either | Usually an expired session, which a refresh renews. If it repeats while signed in, the setup events the page sends. |
| `REP-ERROR-HISTORY` | Replika sent an `error` event after a history request | Site | The history request the page sends, and its chat ID. |
| `REP-HISTORY` | A `history` event has no list of messages | Site | The `history` event's payload. |
| `REP-MESSAGE` | A message has no ID or no readable time | Site | The fields of a message in the `history` event. |
| `REP-SOCKET` | The WebSocket reported an error | Temporary | The participant's connection. If it repeats, whether `wss://ws.replika.ai/v17` still accepts connections. |
| `REP-CLOSED` | The connection closed before the export finished | Temporary | As for `REP-SOCKET`. |
| `REP-INTERNAL` | An error that no code names, such as a send that fails | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

### Kindroid Codes

Requests go to `https://api.kindroid.ai/v1/get-chat-messages`. Compare a response with
Kindroid's API documentation.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `KIN-NETWORK` | No response | Temporary | The participant's connection, or a firewall, VPN or blocker that stops api.kindroid.ai. |
| `KIN-TIMEOUT` | A request took over 60 seconds | Temporary | The participant's connection. |
| `KIN-400` | HTTP 400, which Kindroid sends for a chat it cannot find | Either | The chat open in the tab: it must be one-to-one. If it repeats there, the request's fields. |
| `KIN-401` | HTTP 401: the key is not accepted | Participant | A regenerated key replaces the old one. If the current key fails, how the API expects the key. |
| `KIN-403` | HTTP 403 | Either | Whether the key belongs to the account that has the Kin. |
| `KIN-429` | HTTP 429: the 30-second or the daily limit | Temporary | How many exports the participant ran that day: Kindroid allows 600 requests a day. |
| `KIN-5XX` | HTTP 500 or above | Temporary | Whether Kindroid is down. |
| `KIN-HTTP` | Any other HTTP status, shown in the message | Site | The status, against the API documentation. |
| `KIN-JSON` | The response is not JSON | Site | The response. |
| `KIN-RESPONSE` | The response has no `messages` list or no `pagination.hasMore` | Site | The response's fields. |
| `KIN-EMPTY` | The first request found no messages | Either | Whether the right chat is open and has messages in Kindroid. |
| `KIN-MESSAGE` | A message's fields have the wrong types | Site | The message fields. |
| `KIN-ORDER` | Messages are not oldest first | Site | The order within a page. |
| `KIN-BEFORE-FROM` | A page asked from the From date has an older message | Site | How the request's start time is read. |
| `KIN-REPEAT` | A page that promised more has no new messages | Site | The paging cursor. |
| `KIN-INTERNAL` | An error that no code names | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

### Claude Codes

Requests run in the participant's claude.ai tab: first `/api/organizations`, then the
chat in each organization in turn. A failed organization list has a `CLA-ORGS-` code and
a failed chat request a plain `CLA-` one. A 403 or any other 4xx but 401 and 429 for the
chat is that organization saying no, so the next one is asked.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `CLA-TAB` | Chrome could not run the extension's function in the tab, or it returned nothing usable | Participant | A tab that was closed, reloading or showing an error page. If it repeats after a refresh: CompanionLink's **Site access** in `chrome://extensions`, which must allow the site; a managed Chrome's policy that blocks extensions there; and errors for CompanionLink in `chrome://extensions`. |
| `CLA-ORGS-NETWORK` | No response to the organization list, or none within 60 seconds | Temporary | The participant's connection. |
| `CLA-ORGS-JSON` | The organization list is not JSON, such as a check page | Either | Whether the tab shows a check or error page. |
| `CLA-ORGS-401`, `CLA-ORGS-403` | HTTP 401 or 403 for the organization list | Participant | Whether the participant is signed in. If it repeats while signed in, how claude.ai now signs requests. |
| `CLA-ORGS-429` | HTTP 429 for the organization list | Temporary | How many exports were run in a row. |
| `CLA-ORGS-5XX` | HTTP 500 or above for the organization list | Temporary | Whether Claude is down. |
| `CLA-ORGS-HTTP` | Any other failed status for the organization list, shown in the message | Site | The status: one that repeats means the request changed. |
| `CLA-ORGS` | The organization list is not a list of objects with a `uuid` | Site | The `/api/organizations` response. |
| `CLA-ORGS-EMPTY` | The organization list is empty | Either | Whether the participant is signed in: a signed-in account always has one. |
| `CLA-NETWORK` | No response to a chat request, or none within 60 seconds | Temporary | The participant's connection. |
| `CLA-JSON` | A chat response is not JSON, such as a check page | Either | Whether the tab shows a check or error page. |
| `CLA-401` | HTTP 401 for a chat request, just after the organization list was read | Either | Whether the participant signed out during the export. If it repeats while signed in, how the chat request is signed. |
| `CLA-429` | HTTP 429 for a chat request | Temporary | How many exports were run in a row. |
| `CLA-5XX` | HTTP 500 or above for a chat request | Temporary | Whether Claude is down. |
| `CLA-HTTP` | A failed status for a chat request that is neither a 4xx nor a 5xx, shown in the message | Site | The status, such as a redirect: the chat request changed. |
| `CLA-ORG` | No organization has the chat | Either | Whether the participant is signed in to the study account and the chat still exists. If it opens in Claude, the chat request's address. |
| `CLA-CHAT` | The chat's `uuid` does not match, or it has no `chat_messages` list | Site | The chat response. |
| `CLA-LEAF` | A chat with messages has no `current_leaf_message_uuid` | Site | The chat response. |
| `CLA-NOT-FINISHED` | A message hangs below the visible branch's last message | Participant | Whether Claude was still replying or a reply failed. If it repeats on a finished chat, how the response marks the visible branch. |
| `CLA-BRANCH` | The visible branch names a missing message or loops | Site | The messages' `parent_message_uuid`. |
| `CLA-TIME` | A message on the visible branch has no time with a time zone | Site | The messages' `created_at`. |
| `CLA-MESSAGE` | A message in the dates has a wrong ID, sender or content | Site | The message fields. |
| `CLA-INTERNAL` | An error that no code names | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

### ChatGPT Codes

One function in the participant's chatgpt.com tab reads the access token from
`/api/auth/session`, then pages through `/backend-api/conversations/` and the chat's ID.
A failed session request has a `GPT-SESSION-` code and a failed chat request a plain
`GPT-` one.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `GPT-TAB` | Chrome could not run the extension's function in the tab, or it returned nothing usable | Participant | A tab that was closed, reloading or showing an error page. If it repeats after a refresh: CompanionLink's **Site access** in `chrome://extensions`, which must allow the site; a managed Chrome's policy that blocks extensions there; and errors for CompanionLink in `chrome://extensions`. |
| `GPT-SESSION-NETWORK` | No response to the session request, or none within 60 seconds | Temporary | The participant's connection. |
| `GPT-SESSION-JSON` | The session response is not JSON, such as a check page | Either | Whether the tab shows a check or error page. |
| `GPT-SESSION-401`, `GPT-SESSION-403` | HTTP 401 or 403 for the session | Participant | Whether the participant is signed in. If it repeats while signed in, how the session request is sent. |
| `GPT-SESSION-429` | HTTP 429 for the session | Temporary | How many exports were run in a row. |
| `GPT-SESSION-5XX` | HTTP 500 or above for the session | Temporary | Whether ChatGPT is down. |
| `GPT-SESSION-HTTP` | Any other failed status for the session, shown in the message | Site | The status: one that repeats means the session request changed. |
| `GPT-SESSION` | The session has no access token | Either | Whether the participant is signed in: a signed-out session has none. If signed in, where the session response keeps the token. |
| `GPT-NETWORK` | No response to a chat request, or none within 60 seconds | Temporary | The participant's connection. |
| `GPT-JSON` | A chat response is not JSON, such as a check page | Either | Whether the tab shows a check or error page. |
| `GPT-401`, `GPT-403` | HTTP 401 or 403 for a chat request, after the session gave a token | Either | Whether the participant signed out during the export. If it repeats while signed in, how the chat requests send the token. |
| `GPT-404` | HTTP 404 for the chat's newest page | Either | Whether the chat exists in the account the participant is signed in to. If it opens in ChatGPT, the chat request's address. |
| `GPT-429` | HTTP 429 for a chat request | Temporary | How many exports were run in a row. |
| `GPT-5XX` | HTTP 500 or above for a chat request | Temporary | Whether ChatGPT is down. |
| `GPT-HTTP` | Any other failed status for a chat request, including a 404 for an older page, shown in the message | Site | The status: one that repeats, or a 404 for an older page, means the chat or paging request changed. |
| `GPT-PAGE` | A page has no `messages` list or no `page_info.has_previous_page` | Site | The page's fields. |
| `GPT-CHAT` | The newest page's `conversation_id` is not the chat's | Site | The page's fields. |
| `GPT-NODE` | The newest page has messages but no `current_node` | Site | The page's fields. |
| `GPT-NODE-LAST` | `current_node` is not the newest message on the newest page | Participant | Whether ChatGPT was still replying. If it repeats on a finished chat, how the response marks the newest message. |
| `GPT-EMPTY` | The newest page has no messages and no older page | Site | The page's fields. |
| `GPT-OLDER-EMPTY` | An older page that was promised has no messages | Site | The paging cursor. |
| `GPT-MESSAGE-ID` | A message has no ID | Site | The message fields. |
| `GPT-REPEAT` | A message has an ID already seen, on its page or a newer one | Site | Message IDs across pages: overlapping pages mean the paging cursor changed. |
| `GPT-ROLE` | A message has no `author.role` | Site | The message fields. |
| `GPT-TYPE` | A message has no `content.content_type` | Site | The message fields. |
| `GPT-TIME` | A message that could be a row has no `create_time` between 2020 and 2100 in seconds | Site | The message's `create_time`, and its unit. |
| `GPT-PARTS` | A text message has no `parts` list, or a `text` message has a part that is not text | Site | The message's `content.parts`. |
| `GPT-TRANSCRIPT` | A voice transcript part has no text | Site | The part's fields. |
| `GPT-PART-UNSUPPORTED` | A part of a kind the extension does not know has text | Site | The part's `content_type`: a new kind may need exporting. Affects only chats with such a message in the dates; other chats still export. |
| `GPT-UNSUPPORTED` | A message of a kind the extension does not know has text | Site | The message's `content_type`: a new kind may need exporting. Affects only chats with such a message in the dates; other chats still export. |
| `GPT-IN-PROGRESS` | A message in the dates is still being written | Participant | As for `GPT-NODE-LAST`. |
| `GPT-INTERNAL` | An error that no code names | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

### Gemini Codes

One function in the participant's gemini.google.com tab reads the page's request values
from its scripts, then sends the page's own chat-history request (`batchexecute`,
`hNvQHb`) for 10 turns at a time.

| Code | Check | Cause | What to inspect |
| --- | --- | --- | --- |
| `GEM-TAB` | Chrome could not run the extension's function in the tab, or it returned nothing usable | Participant | A tab that was closed, reloading or showing an error page. If it repeats after a refresh: CompanionLink's **Site access** in `chrome://extensions`, which must allow the site; a managed Chrome's policy that blocks extensions there; and errors for CompanionLink in `chrome://extensions`. |
| `GEM-TOKEN` | The page's request token (`SNlM0e`) is not in its scripts | Either | Whether the participant is signed in: a signed-out page has none. If signed in, where the page now keeps it. |
| `GEM-PAGE` | The page's other request values (`cfb2h`, `FdrFJe`) are not in its scripts | Site | The page's scripts. |
| `GEM-NETWORK` | No response, or none within 60 seconds | Temporary | The participant's connection. |
| `GEM-400` | HTTP 400 | Either | Most likely a stale token, which a refresh renews. If it repeats after a refresh, the request's fields against the page's own. |
| `GEM-401`, `GEM-403` | HTTP 401 or 403 | Participant | Whether the participant is signed in. If it repeats while signed in, how the page's own request is now signed. |
| `GEM-429` | HTTP 429 | Temporary | How many exports were run in a row. |
| `GEM-5XX` | HTTP 500 or above | Temporary | Whether Gemini is down. |
| `GEM-HTTP` | Any other failed status, shown in the message | Site | The status: one that repeats means the request changed. |
| `GEM-GUARD` | A response does not start with the `)]}'` guard line, as for a check page | Either | Whether the tab shows a check or sign-in page. |
| `GEM-ROW` | The response has no `wrb.fr` row for `hNvQHb` with a payload | Site | The response's rows. |
| `GEM-PAYLOAD` | The row's payload is not JSON | Site | The row's payload. |
| `GEM-TURNS` | The newest page has no turns | Site | The payload. |
| `GEM-OLDER-EMPTY` | An older page has no turns | Site | The paging cursor. |
| `GEM-CURSOR` | The next-page cursor is not text | Site | The payload. |
| `GEM-CHAT` | A turn belongs to another chat | Site | The turn's IDs. |
| `GEM-TURN-ID` | A turn has no ID | Site | The turn's IDs. |
| `GEM-CHAIN` | A turn does not name the one before it, across pages too | Site | Paging: a gap, an overlap or a repeated page. |
| `GEM-TIME` | A turn's time is missing or not between 2020 and 2100 | Site | The turn's time. |
| `GEM-ORDER` | A turn is newer than the turn after it | Site | The order of turns. |
| `GEM-PROMPT` | A turn in the dates has no prompt text | Site | The turn's prompt. |
| `GEM-REPLY` | A turn in the dates has no draft on screen with reply text | Site | The turn's drafts, and the ID of the one on screen. |
| `GEM-NOT-FINISHED` | The chat's newest reply is not marked finished, or has no words, as for a reply that is only an image | Either | Whether Gemini was still replying. If it repeats on a finished chat, how the turn marks a finished reply. A newest reply with only an image stops here too; once a newer reply follows it, it gives `GEM-UNSUPPORTED` instead. |
| `GEM-UNSUPPORTED` | A reply in the dates, other than the newest, has no words or has a card | Site | The reply: a new kind may need exporting. Affects only chats with such a reply; other chats still export. |
| `GEM-END` | The last page does not end at the chat's first turn | Site | The paging cursor. |
| `GEM-INTERNAL` | An error that no code names | Bug | Reproduce it on your own account with the window's DevTools open (right-click in the window, then **Inspect**) and **Pause on caught exceptions** on in the Sources panel: it stops at the error the window replaced. |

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
- error codes: one per check, each raised at one place, no data in any message, and the [Error Codes](#error-codes) tables in step with `extension/errors.js`;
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
