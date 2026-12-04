# Export Your ChatGPT Chats

You will save the ChatGPT chats the research team asked you to share, for the dates
they gave you, as files on your computer, then send those files to the team. You need
a **computer with Google Chrome**; this does not work on a phone or tablet.

The research team gives you:

| | |
| --- | --- |
| **Participant ID** | |
| **From date** | |
| **To date** | |
| **How to send the files** | |

## 1. Add CompanionLink to Chrome (once)

1. In Chrome, open [CompanionLink in the Chrome Web Store](https://chromewebstore.google.com/detail/companionlink/eopfeddgggnpngombnnabadjoaadikkh).
2. Click **Add to Chrome**, then **Add extension**.

   ![Add to Chrome button](../images/install-store.png)

3. Click the puzzle-piece icon at the top right of Chrome, then the pin next to
   **CompanionLink**. Its orange heart icon now stays at the top right.

   ![Chrome's extensions menu, puzzle-piece icon and pin circled](../images/install-pin.png)

## 2. Export each chat

CompanionLink exports one chat at a time: the chat open in the tab. Export each chat
the research team asked you to share. If you are not sure whether a chat counts, ask
the team first. **You never have to share a chat you do not want to.**

1. Go to **chatgpt.com** and sign in.
2. Open one of the chats you are sharing. Its address contains `/c/`.
3. If ChatGPT is still replying, wait until it finishes.
4. Click the **CompanionLink** icon at the top right.
5. Type your **Participant ID**, then choose the **From date** and **To date**.
6. Click **Export Chat Log**.
7. Wait until the window says **Downloaded**. A long chat can take a minute or more.

**Sharing more than one chat?** Open the next chat and do steps 2 to 7 again. Each
chat is saved as its own file.

> **Do not click outside the small window until it says Downloaded.** Clicking
> outside closes it and stops the export. If that happens, open CompanionLink and
> export the same chat again.

| Ready to export | Done: the file is saved |
| --- | --- |
| ![CompanionLink with an ID and dates filled in](../images/popup-ready.png) | ![CompanionLink showing Downloaded P040.csv](../images/popup-done.png) |

## 3. Send the files

Your file is in your **Downloads** folder, for example `P040.csv`. If you exported
more than one chat, there is one file per chat: `P040 (1).csv`, `P040 (2).csv`, and
so on. You can open each one to see what it contains: one row per message.
Please do not change them; if you are asked to save changes when you close one,
choose **Don't Save**.

**If the research team asks for notes,** open a file in Excel and type each
note in the last column, **Notes**, in the row of the message it is about; change
nothing else. Then click **File → Save As**, add **notes** to the end of the name,
for example `P040 notes` or `P040 (1) notes`, and choose **CSV UTF-8 (Comma
delimited)** so emojis and other characters stay intact. If Excel asks to replace
a file, do not replace it: check the name. The downloaded file stays as it was.

Send all the files, and any notes files, the way the research team told you, and
tell the team how many chats you exported.

## If something goes wrong

Every error message ends with a code in square brackets, such as `[GPT-SESSION]`.
Before you click anywhere else, copy the message (select it, then press Ctrl+C, or
Cmd+C on a Mac) or write down the code: the window forgets the message when it
closes. If a message comes back after you have done what it says, send it to the
research team, code included.

| The window says | What to do |
| --- | --- |
| It asks you to open a ChatGPT chat, and the boxes are grey | Open the chat itself: its address contains `/c/`. The home page, a temporary chat or a shared link cannot be exported. Then click the icon again. |
| "Sign in to ChatGPT in this tab, refresh the page, then try again." | Sign in to ChatGPT in the same tab, refresh, then export again. |
| "ChatGPT has not finished its last reply in this chat..." | Wait until the reply is complete. If it stopped with an error, click **Try again** on the reply. Then export again. |
| "ChatGPT could not find this chat..." | Open the chat again from ChatGPT's sidebar and check that you are signed in to the account you use for the study. |
| "ChatGPT is limiting requests..." | Wait a few minutes, then export again. |
| "From date cannot be after To date." or "To date cannot be in the future." | Check the dates and choose them again. |
| "Participant ID must contain only letters, numbers..." | Type your Participant ID again, without spaces. |
| The window closed before it said Downloaded | Nothing was saved. Open CompanionLink and export the same chat again. |
| Anything else | Refresh the ChatGPT page and try once more. If it happens again, send the whole message, code included, to the research team. |

## Good to know

- CompanionLink only reads the chat open in the tab: it changes nothing in your
  ChatGPT account, never sees your password, and sends nothing to the research team.
  The files stay on your computer until you send them.
- Only text is exported, including what you said in voice chats. Images, files and
  tool results are not included.
- Both dates are included, in your computer's time zone. If the To date is today, the
  file includes messages up to the moment you click **Export Chat Log**.
