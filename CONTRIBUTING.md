# Contributing

Bug reports, fixes and documentation changes are welcome.

## Keep Participants' Data Out

CompanionLink handles research participants' private conversations. In issues, pull requests and commits, never post:

- real chat messages, exported CSV files, or screenshots of either;
- Participant IDs;
- Kindroid API keys, cookies, session tokens or other sign-in values.

Describe a problem in your own words or with made-up text. Tests use synthetic data only; add new test data the same way.

## Reporting A Broken Export

The apps change their websites without notice, and a change can stop an export. Open an issue with:

- the app: Replika, Kindroid, Claude, ChatGPT or Gemini;
- the CompanionLink version, shown as **Version** under CompanionLink's **Details** in `chrome://extensions`;
- the Chrome version, shown at `chrome://version`;
- the exact error message the extension showed;
- roughly when it happened.

## Reporting A Security Problem

Report it privately: on the repository's **Security** tab, click **Report a vulnerability**. Do not open a public issue.

## Development

There is nothing to install: the extension is plain JavaScript, and the tests use Node.js's built-in test runner. With Node.js 22.6 or newer, run `npm test`. To load the extension in Chrome, see [Development](docs/technical-notes.md#development) in the technical notes.

## Pull Requests

- `npm test` passes. It also runs on every pull request.
- A change in behavior comes with new or updated tests.
- The manifest's permissions are pinned by tests. Open an issue to discuss a change to them first.
- A change to the CSV columns is a breaking change. It needs a new version, updated golden files in `tests/`, and updated docs: the README, the [CSV format](docs/technical-notes.md#csv-format) and the guides. See [Versioning And Releases](docs/technical-notes.md#versioning-and-releases).

## License

Contributions are accepted under the project's license, GPL-3.0-only. See [LICENSE](LICENSE).
