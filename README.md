<p align="center"><img src="icons/icon128.png" width="96" alt="WebNote logo"></p>

<h1 align="center">WebNote: Draw, Highlight & Sticky Notes</h1>

<p align="center"><b>Sticky notes, a text highlighter, drawing tools and screenshots on any web page.<br>Everything stays on your device: no account, no cloud, no tracking.</b></p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/iackibmejkkglddhagppoeifbfgchlni"><img alt="Chrome Web Store" src="https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?logo=googlechrome&logoColor=white"></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/webnote-draw-highlight-/lkmoaolmckolcikghcafiilfgnohibce"><img alt="Microsoft Edge Add-ons" src="https://img.shields.io/badge/Edge%20Add--ons-Install-0078D4?logo=microsoftedge&logoColor=white"></a>
  <a href="https://exus541.github.io/portfolio/details/webnote.html"><img alt="Website" src="https://img.shields.io/badge/Website-exus541.github.io-111827"></a>
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-34A853">
  <a href="https://github.com/exUs541/Website-Notes/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/exUs541/Website-Notes/actions/workflows/ci.yml/badge.svg"></a>
</p>

<p align="center"><img src="store-assets/screenshots/screenshot-1-turn-any-page-into-a-notebook.png" alt="WebNote on a web page: toolbar, sticky notes, highlights and a drawing" width="760"></p>

## Features

- **Sticky notes on any website**: drag, resize, color and tag them, pin them to the page, collapse them to a floating icon. Choose whether a note shows on this page, on the same path or on the whole site.
- **Categories**: create colored categories in the dashboard, put each note in one, filter and group by them in the dashboard and in the notes list on the page.
- **Comments on text and elements**: select text (or right-click an element) and choose **WebNote: Add Comment**. The text gets a small comment icon; hover the icon or the text to read the comment, click the icon to edit it. Comments support Markdown (**bold**, *italic*, ++underline++, lists, links). Every comment can get its own color (ten presets or any color you pick) and its own icon (speech bubble, info, question, link, star, flag, pin and more), so you can apply a color logic of your own; the color is used for the text, the icon, the card and the print marks.
- **Rich notes**: add pictures, GIFs, videos, screenshots of the page and your own drawings to a note, scale them by dragging the corner and record where they came from. Pin a note to a fixed position on the page.
- **Comment mode and shortcuts**: the toolbar has a comment mode; select text and the comment editor opens at once. Every function (tools, stickers, colors, notes, capture, undo, orientation, comment and highlight on the selection) can get its own shortcut in the dashboard under Settings > Keyboard shortcuts.
- **Print with your notes**: printing a page adds numbered marks for the comments and a section with the comments and notes (pictures and sources included) after the page. Switch it off in the dashboard settings.
- **Text highlighter**: highlight text in several colors; highlights are saved and restored automatically.
- **Draw and annotate**: freehand pen, rectangles, circles, lines, arrows and stickers, with undo and redo.
- **Effects and animated stickers**: fireworks, confetti, hearts, sparkles and rockets that play once where you click, animated stickers that stay, and your own GIFs or pictures.
- **Blur and redact**: cover private details with a frosted-glass blur or a solid box before you share a screenshot.
- **Screenshots and screen recording**: capture an area, an element, the visible screen, a full page or a scrolling area; record a tab, a window or the screen with optional audio.
- **Sidebar and dashboard**: search, sort and group your notes, jump back to a note, export and import a JSON backup, exclude websites.
- **Your toolbar, your way**: drag it, switch between horizontal and vertical, minimize or hide it with your own keyboard shortcut, and pick the icon color and opacity. Related tools share one button, and the size stays the same when you zoom the page.
- **Toolbar templates**: under Settings > Toolbar the real toolbar is the preview. Arrange it as you like: every function, down to a single sticker, color or window button, can be a button of its own or share a button with any others; drag to reorder, drop one onto another to group them, choose what a grouped button starts with and give functions shortcuts. Click the small icon to set its color and opacity. Changes apply when you press Save. Start a new template from the default or from another one, choose its websites (paste several at once), set how it starts (open, icon, hidden), its start position and orientation, and switch to it on any page with its own shortcut. The popup has a template picker for the current site.
- **A calmer dashboard**: icon navigation with a Settings submenu (General, Toolbar, Shortcuts, Backup and data), every section can be collapsed and remembers it, and the support, privacy and version links live in the sidebar.
- **English and German**: switch the language with the globe icon in the popup.

| | |
|---|---|
| ![Sticky notes](store-assets/screenshots/screenshot-2-sticky-notes-tags-pinning.png) | ![Highlight, draw and blur](store-assets/screenshots/screenshot-3-highlight-draw-blur.png) |
| ![Screenshots and recording](store-assets/screenshots/screenshot-4-screenshots-and-screen-recording.png) | ![Dashboard](store-assets/screenshots/screenshot-5-dashboard-and-privacy.png) |

## Install

- **Chrome, Brave and other Chromium browsers:** [Chrome Web Store](https://chromewebstore.google.com/detail/iackibmejkkglddhagppoeifbfgchlni)
- **Microsoft Edge:** [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/webnote-draw-highlight-/lkmoaolmckolcikghcafiilfgnohibce)
- **From source:** see [Development](#development).

## Getting started

1. Open any web page, click the WebNote icon and press the note button. You can also right-click and choose **WebNote: Create Note**.
2. Use the floating toolbar to highlight text, draw, take screenshots or open the notes sidebar.
3. Click the WebNote icon and press the dashboard button to see the notes from all your websites.

WebNote does not run on internal browser pages (`chrome://`, `edge://`) or in the extension stores.

## Permissions and privacy

Notes, highlights, drawings and settings stay in `chrome.storage.local` on your device. WebNote has no server and makes no network requests. Read the [privacy policy](docs/PRIVACY_POLICY.md).

| Permission | Why it is needed |
|---|---|
| Access to all websites | show your notes, highlights and drawings on any page you visit |
| `storage`, `unlimitedStorage` | save your notes, comments and settings on your device, also the pictures and videos you add to notes |
| `activeTab`, `scripting` | start WebNote on the current page from the popup |
| `contextMenus` | the right-click actions (note, highlight, comment) |
| `downloads` | save the screenshots and recordings you create |
| `clipboardWrite` | copy a screenshot to the clipboard when you choose to |

## Support

- Questions, bugs or ideas: [open an issue](https://github.com/exUs541/Website-Notes/issues).
- More about WebNote and the other extensions: [exus541.github.io/portfolio](https://exus541.github.io/portfolio/index.html), with a [feedback form](https://exus541.github.io/portfolio/feedback.html).

## Development

The extension runs straight from this folder, there is no build step.

1. Clone the repository.
2. Open `chrome://extensions` (or `edge://extensions`) and switch on **Developer mode**.
3. Choose **Load unpacked** and select the repository folder.

| Path | Purpose |
|---|---|
| `manifest.json` | extension manifest (Manifest V3) |
| `effects.js` | click effects and sticker artwork |
| `background.js` | service worker: context menus, downloads, badge |
| `content.js`, `content.css` | everything on the page: toolbar, notes, highlights, drawing, capture |
| `comments.js` | comments on text and elements: anchoring, icons, hover card, Markdown editor |
| `richtext.js` | Markdown for comments, HTML sanitizer, pictures/videos inside notes (shared with the dashboard) |
| `drawpad.js` | sketch pad for drawings in notes |
| `print.js` | adds comments and notes to a printout |
| `categories.js` | note categories: validation and colors (content script and dashboard) |
| `shortcuts.js` | list of functions with shortcuts, key matching (content script and dashboard) |
| `toolbar.js` | toolbar templates: catalog of functions, layout, default and per-site settings, builds the toolbar markup (content script, popup, dashboard) |
| `icons.js` | all toolbar and dashboard icons |
| `toolbar-editor.js` | the visual toolbar editor of the dashboard (preview, templates, websites) |
| `popup.html`, `popup.js`, `popup.css` | toolbar popup |
| `dashboard.html`, `dashboard.js`, `dashboard.css` | notes dashboard |
| `i18n.js` | English and German strings |
| `icons/` | extension icons |
| `store-assets/` | store texts, screenshots, logo sources and their generator, see its [README](store-assets/README.md) |
| `docs/` | privacy policy |
| `tests/` | `node tests/check.js` runs the source checks |
| `.github/` | release pipeline, see [RELEASING.md](.github/RELEASING.md) |

Contributions are welcome, see [CONTRIBUTING](.github/CONTRIBUTING.md). Please report security problems privately, see [SECURITY](.github/SECURITY.md).

## Credits

- The idea of a keyboard shortcut for every single function was inspired by Jiayi.

## License

This project is licensed under [CC BY-NC 4.0](LICENSE) (Creative Commons Attribution-NonCommercial 4.0 International).

- Free to use, share and adapt for non-commercial purposes.
- Attribution is required: credit the author (exUs541), link to this repository and the license, and indicate changes.
- Commercial use only by prior agreement with the author. Commercial licenses are available on request: contact [exUs541](https://github.com/exUs541).
