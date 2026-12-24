# Contributing to WebNote

Thanks for helping. Bug reports, ideas and pull requests are welcome.

## Before you start

- **Bugs and ideas:** open an [issue](https://github.com/exUs541/Website-Notes/issues/new/choose) and fill in the form.
- **Larger changes:** open an issue first so we can agree on the approach before you invest time.
- **Security problems:** do not use a public issue, see [SECURITY.md](SECURITY.md).

## Working on the code

The extension runs straight from the repository folder, there is no build step.

1. Fork and clone the repository.
2. Open `chrome://extensions` (or `edge://extensions`), switch on **Developer mode** and choose **Load unpacked**.
3. Make your change on a branch and reload the extension to try it.
4. Run the checks locally:

   ```
   node .github/scripts/validate-extension.mjs
   node .github/scripts/package-extension.mjs
   ```

5. Run the tests:

   ```
   node tests/check.js
   ```

## Conventions

- Manifest V3, no remote code, as few permissions as possible.
- Code, comments, UI text and commit messages are in English.
- No emojis in the user interface, use icons.
- Never put user-controlled text into `innerHTML`; use `textContent` or DOM methods.
- Keep pull requests small and focused, and describe what you tested.

## Contributing a larger feature from a fork

For anything bigger than a small fix (a new tool, a new setting, a new permission), please work like this so
every step stays traceable and you are credited for it:

1. **One issue per feature.** Open a feature request first and say what it does, which files it touches and
   whether it needs a new permission. We agree on scope there, before you invest time.
2. **Fork, then one branch per feature**, named `feat/<short-name>`, created from the current `main`.
   Do not bundle several features into one branch, and do not reformat files you are not changing.
3. **Open a draft pull request** as soon as there is something to look at. Write `Fixes #<issue>` in the
   description. Mark it ready for review when it is finished.
4. **Keep your own name on your work.** Commit with the name and e-mail address of your GitHub account. The
   repository uses squash merges: the merged commit is authored by the person who opened the pull request, so
   you appear as the author in the history and in the contributors graph. Co-authors can be added with
   `Co-authored-by:` lines.
5. **Review and test.** CI runs on every pull request (the first one from a new contributor has to be approved
   by a maintainer before it runs). A maintainer reads the diff and tries the branch as an unpacked extension
   before anything is merged. Fixes requested in review are pushed to the same branch, the pull request stays
   the same.
6. **Release.** Do not change `version` in `manifest.json`. A maintainer groups merged features into a release.

### What a feature pull request needs

- It works without a build step: plain files that Chrome loads directly. If you need a third-party library,
  add the minified file in a `vendor/` folder with its license and version, and say so in the pull request.
- Every UI string is in `i18n.js` in English and German (`node tests/check.js` checks this). No emojis, use icons.
- Shortcuts are registered as actions in `shortcuts.js` so they appear in Settings > Keyboard shortcuts.
- Stored data stays backward compatible: notes written by the current version must still open, and new fields
  are optional.
- A new permission is explained in the pull request, and added to the permissions table in the README. Prefer
  an optional permission that is requested when the feature is first used.
- Tests for the new logic are added to `tests/check.js`, or a short manual test plan is in the description.

### AI assistance

Using Copilot or another AI assistant is fine. Say so in the pull request, read and test every change yourself,
and check that nothing you paste in comes with a license that does not fit [CC BY-NC 4.0](../LICENSE).

## Releases

Maintainers release by raising `version` in `manifest.json` on the default branch, see
[RELEASING.md](RELEASING.md). Please do not change the version in a pull request unless asked.

## License

By contributing you agree that your contribution is licensed under the same terms as the project,
[CC BY-NC 4.0](../LICENSE).
