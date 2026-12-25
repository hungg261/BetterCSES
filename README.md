# BetterCSES v1.5.0

**BetterCSES** is a browser extension designed to enhance the user experience on the CSES Online Judge. This project is a fork of [CSES Helper](https://github.com/dada878/CSES-Helper).


## Key Features

The following enhancements are integrated directly into the CSES interface to streamline your competitive programming workflow.

| Feature | Description | Preview |
| :--- | :--- | :--- |
| **Statistics & TOC** | Dashboard navigation and progress tracking. | <img src="assets/extension/dashboard_toc.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Solved counter** | Problem count for each topic. | <img src="assets/extension/solved_counter.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Tags & Tips** | Supplemental problem categorizations and hints. | <img src="assets/extension/problem_tags_and_tips.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Problem sorting** | Sort the problem set by different criteria. | <img src="/assets/extension/sort_problems.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Flatten list** | Toggle a flat list view for all problems. | <img src="assets/extension/flatten_problem_list.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Show unsolved** | Filter for attempted tasks not yet solved. | <img src="assets/extension/show_unsolved.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Copy example** | One-click copy for sample inputs and outputs. | <img src="assets/extension/copy_example.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Quick submission** | Submit code via text area without file upload. | <img src="/assets/extension/submit_code.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Submit from the task page** | Submit from right below the statement. `Alt+Q` jumps to the code box, `Ctrl+Enter` (`Cmd+Enter`) submits, `Tab` indents. | <img src="assets/extension/quick_submit.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Settings** | The ⚙ button in the bottom left corner of every page (or `Alt+,`) switches features on and off, translates every task automatically and sets what `Tab` types. Choices are remembered. | <img src="assets/extension/settings.png" width="300" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Clipboard tools** | Copy source code and shared solutions. | <img src="/assets/extension/copy_code.png" width="400" style="border: 1px solid #ddd; border-radius: 4px; margin-bottom: 4px;"> <br> <img src="/assets/extension/copy_shared_code.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Translation** | Translate problem statements (Beta). | <img src="assets/extension/translate_languages.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Problem navigator** | Go to the previous or next problem. | <img src="assets/extension/problem_navigation.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Back to Top** | Scroll back to the top of the page. | <img src="assets/extension/back_to_top.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Tags filter & random problem** | Browse and pick random problems by tags. | <img src="assets/extension/tags_filter.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |
| **Search problem** | Search problems by link, ID, or title. | <img src="assets/extension/search_problem.png" width="400" style="border: 1px solid #ddd; border-radius: 4px;"> |

## Development

Loading the folder as an unpacked extension needs no tools: `js/main.js` and `js/popup.js` are committed. They are **generated from `src/`**, so edit `src/` and rebuild.

```sh
npm install        # once
npm run build      # src/ -> js/
npm run check      # build, lint, type-check and every test
```

| Folder | Contents |
| :--- | :--- |
| `src/core` | Pure logic: routing, statistics, sorting, tag filtering, settings. |
| `src/data` | Tags/tips, preferences and settings, code drafts, translation and submission; `fetch` and storage are passed in. |
| `src/ui` | Shared DOM building blocks and styles. |
| `src/features` | One module per feature. |
| `src/content`, `src/popup` | Entry points. `content/services.js` is where browser APIs are wired up. |

Tests live in `test/`: `unit` and `component` exercise `src/`; `characterization` runs the built scripts in jsdom; `e2e` loads the extension into an installed Chrome with the network sandboxed (set `CHROME_PATH` if it is not found; skipped when there is none). Do not update snapshots (`-u`) unless a change in behaviour is intended.

GitHub Actions runs `npm run check` on every push and pull request, and fails when `js/` was not rebuilt from `src/`.

Run tests through the npm scripts rather than `npx vitest`: on Windows, Vitest fails when the drive letter is lowercase (as in many VS Code terminals), and `scripts/vitest.mjs` works around that.

`database/tags.json` and `database/tips.json` are downloaded from the `master` branch by installed extensions: do not move them.

When packaging a release, include only `manifest.json`, `popup.html`, `assets/`, `css/`, `database/` and `js/`.
