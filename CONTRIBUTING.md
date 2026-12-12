# Contributing

Bug reports, fixes and documentation changes are welcome.

## Keep Participants' Data Out

CompanionLink handles research participants' private conversations. In issues, pull requests and commits, never post:

- real chat messages, exported CSV files or screenshots of either;
- Participant IDs, account IDs, email addresses or the names of chats or companions;
- chat links, which contain the chat's ID;
- HAR files, network responses or console logs from a chat page, which hold both messages and sign-in values;
- Kindroid API keys, cookies, session tokens or other sign-in values.

Describe a problem in your own words or with made-up text. Tests use synthetic data only; add new test data the same way.

## Reporting A Broken Export

The apps change their websites without notice, and a change can stop an export. Open an issue with:

- the app;
- the CompanionLink version, shown as **Version** under CompanionLink's **Details** in `chrome://extensions`;
- the Chrome version, shown at `chrome://version`;
- the code at the end of the error message, such as `[GEM-TOKEN]`, and the message word for word. Versions up to 0.5.0 show no code, and a message from them can contain an ID: replace any ID or name in it with X;
- whether it happens again after refreshing the page and signing in again;
- roughly when it happened.

## Reporting A Security Problem

Report it privately: on the repository's **Security** tab, click **Report a vulnerability**. Do not open a public issue.

## Development

There are no dependencies to install. Run `npm test`; [Development](docs/technical-notes.md#development) in the technical notes gives the Node.js version and how to load the extension in Chrome.

## Pull Requests

- `npm test` passes. It also runs on every pull request.
- A change in behavior comes with new or updated tests.
- A new check that stops an export gets its own code in `extension/errors.js` and a row in [Error Codes](docs/technical-notes.md#error-codes). Tests fail if the two differ.
- The manifest's permissions are pinned by tests. Open an issue to discuss a change to them first.
- `CITATION.cff` repeats the README's title and first paragraph as `title` and `abstract`, and GitHub's **Cite this repository** reads it. Keep that paragraph plain text, without links or formatting, and change the two together; a test checks.
- A change to the CSV format (its columns, their order or values, or the file name) is a breaking change. It needs a new version, updated golden files in `tests/`, and updated docs: the README, including its sample output, the [CSV format](docs/technical-notes.md#csv-format) and the guides. See [Versioning And Releases](docs/technical-notes.md#versioning-and-releases).

## License

Contributions are accepted under the project's license, GPL-3.0-only. See [LICENSE](LICENSE).
