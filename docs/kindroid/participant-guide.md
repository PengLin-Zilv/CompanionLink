# Export Your Kindroid Chat

You will save your chat with your Kin, for the dates the research team gave you, as a
file on your computer, then send that file to the team. You need a **computer with
Google Chrome**; this does not work on a phone or tablet.

The research team gives you:

| | |
| --- | --- |
| **Participant ID** | |
| **From date** | |
| **To date** | |
| **How to send the file** | |

## 1. Add CompanionLink to Chrome (once)

1. In Chrome, open [CompanionLink in the Chrome Web Store](https://chromewebstore.google.com/detail/companionlink/eopfeddgggnpngombnnabadjoaadikkh).
2. Click **Add to Chrome**, then **Add extension**.

   ![Add to Chrome button](../images/install-store.png)

3. Click the puzzle-piece icon at the top right of Chrome, then the pin next to
   **CompanionLink**. Its orange heart icon now stays at the top right.

   ![Chrome's extensions menu, puzzle-piece icon and pin circled](../images/install-pin.png)

## 2. Copy your Kindroid API key

CompanionLink needs this key to download your chat. Copy it first: the CompanionLink
window closes when you click anywhere outside it.

1. Go to **kindroid.ai** and sign in.
2. Click **Profile**, then **Preferences**.
3. Scroll to **Advanced** and click **Open** next to **API & Integrations**.

   ![Kindroid Preferences: Profile, Preferences and the API Open button circled](../images/kindroid-api-key.png)

4. Reveal your API key (it starts with `kn_`) and copy it.

> **Your API key works like a password.** Do not send it to anyone, including the
> research team.

## 3. Export

1. Open your one-to-one chat with the Kin the study is about, not a group chat.
2. Click the **CompanionLink** icon at the top right.
3. Type your **Participant ID**, then choose the **From date** and **To date**.
4. Click the **Kindroid API key** box and paste your key.
5. Click **Export Chat Log**.
6. Wait until the window says **Downloaded**. A long date range can take several
   minutes. "Waiting ... s" is normal: CompanionLink is pausing for Kindroid's limit.
7. If the window names a different Kin, delete the file, open the right chat and
   export again.

> **Do not click outside the small window until it says Downloaded.** Clicking
> outside closes it and stops the export. If that happens, open CompanionLink, paste
> your key and export again.

| Ready to export | Done: the file is saved |
| --- | --- |
| ![CompanionLink with an ID, dates and a key filled in](../images/popup-kindroid-ready.png) | ![CompanionLink showing Downloaded P040.csv (chat with Ava)](../images/popup-kindroid-done.png) |

## 4. Send the file

The file is in your **Downloads** folder, named after your ID, for example
`P040.csv`. You can open it to see what it contains: one row per message.
Please do not change it; if you are asked to save changes when you close it, choose
**Don't Save**.

**If the research team asks for notes,** open the file in Excel and type each
note in the last column, **Notes**, in the row of the message it is about; change
nothing else. Then click **File → Save As**, add **notes** to the end of the name,
for example `P040 notes`, and choose **CSV UTF-8 (Comma delimited)** so emojis and
other characters stay intact. If Excel asks to replace a file, do not replace it:
check the name. The downloaded file stays as it was.

Send the file, and your notes file if you made one, the way the research team told
you.

## If something goes wrong

Every error message ends with a code in square brackets, such as `[KIN-401]`.
Before you click anywhere else, copy the message (select it, then press Ctrl+C, or
Cmd+C on a Mac) or write down the code: the window forgets the message when it
closes. If a message comes back after you have done what it says, send it to the
research team, code included, but never your key.

| The window says | What to do |
| --- | --- |
| It asks you to open a one-to-one Kindroid chat, and the boxes are grey | Open the chat with your Kin, not a group chat, then click the CompanionLink icon again. |
| "Paste your Kindroid API key. It starts with kn_." | Clear the key box, copy the key from Kindroid again and paste it. |
| "Kindroid did not accept this API key..." | Copy your current key again. If you made a new key, only the new one works. |
| "Kindroid is limiting requests..." | Wait a minute, paste your key again, then export. If it keeps happening, try tomorrow. |
| "No messages found for this Kindroid chat..." or "Kindroid could not find this chat..." | Open the chat with your Kin again, then export again. |
| "From date cannot be after To date." or "To date cannot be in the future." | Check the dates and choose them again. |
| "Participant ID must contain only letters, numbers..." | Type your Participant ID again, without spaces. |
| The window closed before it said Downloaded | Nothing was saved. Open CompanionLink, paste your key and export again. |
| Anything else | Paste your key again and try once more. If it happens again, send the whole message, code included, to the research team, but never your key. |

## Good to know

- CompanionLink only reads your chat: it changes nothing in your Kindroid account
  and sends nothing to the research team. The file stays on your computer until you
  send it.
- Your API key is used only to download your chat. It is never saved and is cleared
  after each export, so paste it again each time.
- Both dates are included, in your computer's time zone. If the To date is today, the
  file includes messages up to the moment you click **Export Chat Log**.
