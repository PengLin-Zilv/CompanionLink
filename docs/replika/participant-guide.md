# Participant Instructions

> This guide covers Replika; see the [Kindroid](../kindroid/participant-guide.md), [Claude](../claude/participant-guide.md), [ChatGPT](../chatgpt/participant-guide.md) and [Gemini](../gemini/participant-guide.md) instructions for those apps.

Use these steps to export the Replika chat log requested by the research team.

## Before You Start

Have these items ready:

- Google Chrome on a computer;
- your Replika login;
- the Chrome Web Store link from the research team;
- your assigned Participant ID;
- your assigned From date and To date;
- the study's file-submission instructions.

## Install The Extension

1. Open the Chrome Web Store link provided by the research team.
2. Click **Add to Chrome**.
3. Click **Add extension** to confirm.
4. Open Chrome's Extensions menu and select **CompanionLink**.

## Export Your Chat Log

1. In Chrome, go to [my.replika.com](https://my.replika.com) and sign in.
2. Refresh the Replika page and wait for the chat to load.
3. Open **CompanionLink**.
4. Enter the Participant ID provided by the research team.
5. Select the provided **From date** and **To date**.
6. Click **Export Chat Log**.
7. Keep the Replika tab and extension open while the export runs.
8. Wait until the extension displays `Downloaded P<Participant ID>.csv`.
9. Confirm that the file is in Chrome's Downloads folder.

Both selected dates are included and use your computer's time zone automatically. Check that your computer's time zone is correct before exporting. If the To date is today, the export includes messages through the time you click **Export Chat Log**.

## Add Notes

If the research team asks you to add notes, type them in the file's last column, **Notes** (column H). You save your notes in a copy, the notes file, so the downloaded file stays as it is. These steps use Microsoft Excel. If you do not have Excel, or it has no **CSV UTF-8** option when you save, ask the research team before saving.

1. Open the file with Excel: right-click it and choose **Open With**, then **Excel**. If all the text is in column A, close Excel without saving and tell the research team. If Excel asks whether to convert data, choose **Don't Convert**.
2. Click the **Notes** cell in the row of the message you want to add a note to, and type your note. Use one cell per message.
3. Do not change, sort, delete or move anything else in the file, even if Excel shows dates and times differently.
4. Click **File → Save As** (**Save a Copy** in some versions). Keep the same folder, and change the name to the file's name followed by `notes`, for example `P040 notes` (Excel adds `.csv`). Choose **CSV UTF-8 (Comma delimited)** as the file type. Other types can turn emojis and some letters into question marks.
5. Click **Save**. If Excel asks whether to replace a file, click **Yes** (**Replace** on a Mac) only if the name it shows ends in `notes` or `notes.csv`, such as `P040 notes.csv`; otherwise click **No** (**Cancel** on a Mac) and change the name as in step 4. If Excel asks whether to keep using this format, click **Yes**.
6. If Excel asks whether to save when you close it, click **Don't Save**. Your notes are already in the notes file, and the downloaded file must stay as it is.

If you open the file only to look at it, close Excel without saving. To add more notes later, follow the same steps with your notes file, not the downloaded file, and keep its name in step 4.

## Submit The Files

Submit the downloaded chat log file, and its notes file if you added notes, using the method provided by the research team.

## Troubleshooting

### The extension asks you to open Replika

Make sure the active tab's address is my.replika.com (not replika.com), confirm that you are signed in, then click the extension again.

### The Replika session was not captured

Refresh the Replika tab, wait for the chat to load, then try again.

### The file did not download

Check Chrome's Downloads page and any download warning. Retry the export and keep the extension open until it confirms the download.

### Excel changed your note or showed an error

This can happen when a note starts like a date, a number or a formula, such as `10/10`, `+1` or `=)`. Type an apostrophe before the note, for example `'10/10`. The apostrophe is not saved in the file. If you open your notes file again, Excel can change those notes again, so retype them with the apostrophe before saving.

### The file was saved as another type

If Excel is still open, save again as **CSV UTF-8 (Comma delimited)** with the notes name, such as `P040 notes`, and replace the notes file. Otherwise, tell the research team.

### You saved over the downloaded file

Tell the research team.

### The export stopped or showed another error

Refresh Replika and retry once with the same Participant ID and dates. If the problem continues, send the exact error message to the research team.
