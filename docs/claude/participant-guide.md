# Participant Instructions: Claude

> This guide covers Claude; see the [Replika](../replika/participant-guide.md), [Kindroid](../kindroid/participant-guide.md), [ChatGPT](../chatgpt/participant-guide.md) and [Gemini](../gemini/participant-guide.md) instructions for those apps.

Use these steps to export the Claude chats you want to share.

## Before You Start

Have these items ready:

- Google Chrome on a computer;
- your Claude login;
- the Chrome Web Store link from the research team;
- your assigned Participant ID;
- your assigned From date and To date;
- the study's file-submission instructions.

## Install The Extension

1. Open the Chrome Web Store link provided by the research team.
2. Click **Add to Chrome**.
3. Click **Add extension** to confirm.
4. Open Chrome's Extensions menu and select **CompanionLink**.

If CompanionLink is already installed, Chrome updates it automatically. If, on a
Claude chat, CompanionLink asks you to open Replika or Kindroid without mentioning Claude,
remove CompanionLink and install it again from the link.

## Export Each Chat

CompanionLink exports one chat at a time: the chat open in the tab. **Export each chat
you want to share.**

1. In Chrome, go to [claude.ai](https://claude.ai) and sign in.
2. Open one of the chats you are sharing. Its address starts with
   `claude.ai/chat/`.
3. If Claude is still replying, wait until it finishes.
4. Open **CompanionLink**.
5. Enter the Participant ID provided by the research team.
6. Select the provided **From date** and **To date**.
7. Click **Export Chat Log**.
8. Keep the extension window open until it displays
   `Downloaded P<Participant ID>.csv`. This usually takes a few seconds.
9. Repeat steps 2-8 for each other chat you are sharing. CompanionLink
   shows the same message each time, but Chrome saves the next files as
   `P<Participant ID> (1).csv`, `P<Participant ID> (2).csv`, and so on. Keep all of
   them. If Chrome asks where to save a file, do not replace an earlier one.

Both selected dates are included and use your computer's time zone automatically. Check that your computer's time zone is correct before exporting. If the To date is today, the export includes messages through the time you click **Export Chat Log**.

## Add Notes

If the research team asks you to add notes, type them in each file's last column,
**Notes** (column H). You save each file's notes in a copy of it, its notes file, so
the downloaded file stays as it is. Follow these steps for each file you add notes
to. They use Microsoft Excel. If you do not have Excel, or it has no **CSV UTF-8**
option when you save, ask the research team before saving.

1. Open the file with Excel: right-click it and choose **Open With**, then **Excel**.
   If all the text is in column A, close Excel without saving and tell the research
   team. If Excel asks whether to convert data, choose **Don't Convert**.
2. Click the **Notes** cell in the row of the message you want to add a note to,
   and type your note. Use one cell per message.
3. Do not change, sort, delete or move anything else in the file, even if Excel shows
   dates and times differently.
4. Click **File → Save As** (**Save a Copy** in some versions). Keep the same folder,
   and change the name to the file's name followed by `notes`, for example
   `P040 notes` for `P040.csv`, or `P040 (1) notes` for `P040 (1).csv` (Excel adds
   `.csv`). Choose **CSV UTF-8 (Comma delimited)** as the file type. Other types can
   turn emojis and some letters into question marks.
5. Click **Save**. If Excel asks whether to replace a file, click **Yes**
   (**Replace** on a Mac) only if the name it shows ends in `notes` or `notes.csv`,
   such as `P040 notes.csv`; otherwise click **No** (**Cancel** on a Mac) and change
   the name as in step 4. If Excel asks whether to keep using this format, click
   **Yes**.
6. If Excel asks whether to save when you close it, click **Don't Save**. Your notes
   are already in the notes file, and the downloaded file must stay as it is.

If you open a file only to look at it, close Excel without saving. To add more notes
later, follow the same steps with your notes file, not the downloaded file, and keep
its name in step 4.

## Submit The Files

You can open each file before submitting it to see exactly what it contains. Submit
the downloaded files, and the notes file for each one you added notes to, using the
method provided by the research team.

## Troubleshooting

### "Open Replika, a one-to-one Kindroid chat, a Claude chat, a ChatGPT chat or a Gemini chat in this tab..."

Open the chat itself: its address starts with `claude.ai/chat/`. A new chat, the
list of chats, a project page or a shared link cannot be exported. Then click the
extension again.

### "Sign in to Claude in this tab, refresh the page, then try again."

Sign in to Claude in the same tab, refresh the page, then export again.

### "Claude has not finished its last reply in this chat..."

Wait until Claude's reply is complete. If the reply stopped with an error, click
**Retry** in Claude. Then export again.

### "Claude could not find this chat..."

Open the chat again from Claude's sidebar, check that you are signed in to the
account you use for the study, then export again.

### "Claude is limiting requests..."

Wait a few minutes, then export again.

### The extension closed before the download

Nothing was saved. Open the extension again, enter the same Participant ID and dates,
and export again.

### Excel changed your note or showed an error

This can happen when a note starts like a date, a number or a formula, such as
`10/10`, `+1` or `=)`. Type an apostrophe before the note, for example `'10/10`. The
apostrophe is not saved in the file. If you open your notes file again, Excel can
change those notes again, so retype them with the apostrophe before saving.

### The file was saved as another type

If Excel is still open, save again as **CSV UTF-8 (Comma delimited)** with the notes
name, such as `P040 notes`, and replace the notes file. Otherwise, tell the research
team.

### You saved over the downloaded file

Tell the research team.

### Another error

Refresh the Claude page and try once more. If the problem continues, send the exact
error message to the research team.
