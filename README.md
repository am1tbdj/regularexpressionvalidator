# Regular Expression Validator
## CSET302 Milestone II
Faculty: Upasana  
Members: Amit Bhardwaj (S24CSEU2799), Aditya Rao (S24CSEU2617)  
Group ID: __________

## Overview
A classical regular-expression validator and full-string matcher over {a, b}.
The engine uses a recursive-descent parser, an AST, Thompson epsilon-NFA construction,
and active-state simulation. It does not use JavaScript RegExp to recognize user input.
Native RegExp appears only in the independent differential test oracle.

## Supported features
- Literal a and b, union |, implicit concatenation, star *, grouping and explicit ε.
- Valid/invalid syntax with one-based diagnostic position.
- Accepted/rejected complete test strings, including blank input as the empty string.
- AST JSON, epsilon-NFA transition table, full active-state trace and step controls.
- Built-in examples, reset and JSON download in the browser UI.
- The same engine can be run from a command line, without a browser.

## Prerequisites and dependencies
- Browser interface: a current desktop or mobile browser supporting ES2021 JavaScript.
  No server, npm install, API key, account or runtime package is needed for the interface.
- CLI and core tests: Node.js 18 or newer. Tested engine environment: Node.js v24.22.3,
  Linux x64. Windows and macOS setup instructions are provided but were not executed.
- Optional UI automation: Playwright 1.62.1 and its Chromium browser, requiring npm install.
- Python 3 is optional for serving files over localhost.
- The runtime has zero third-party JavaScript dependencies. Playwright is development-only.

## Installation and run
1. Extract the ZIP completely before running files. Keep all folders together.
2. Open `SourceCode/index.html` in a browser, or double-click `Run_Simulator.bat` on Windows.
3. Enter `(a|b)*abb` and `aababb`, then select Validate.
4. For an empty input string, leave the test-string field blank. Do not type ε in that field.

If a browser blocks local JavaScript, serve the folder instead:
```sh
cd SourceCode
python -m http.server 8000
```
Open http://localhost:8000. This address works only while the server is running on your computer.
On Windows, `py -m http.server 8000` is another option if the Python launcher is installed.

## Command-line examples
From the package root:
```sh
node SourceCode/cli.js "(a|b)*abb" "aababb"
node SourceCode/cli.js "a*" ""
node SourceCode/cli.js "a|" "a"
node SourceCode/demo.js
```
The first result has `status: accepted`, 14 NFA states, start 0 and final 13.
The second accepts the empty string. The third reports `syntax_error` at position 3.
Exit codes: 0 for a completed accepted/rejected run, 2 for a validation or usage error.
The JSON fields are documented in `SourceCode/CODE_DOCUMENTATION.md`.

## Project structure and entry points
| Path | Responsibility |
|---|---|
| Report/ | Technical PDF and editable DOCX |
| SourceCode/index.html | Browser entry point |
| SourceCode/styles.css | Responsive visual layout |
| SourceCode/core.js | Parser, AST, Thompson construction and simulation |
| SourceCode/app.js | Browser form, errors, tables, steps and JSON export |
| SourceCode/cli.js | JSON command-line entry point |
| SourceCode/demo.js | Compact demonstration entry point |
| SourceCode/package.json | npm commands and optional pinned development dependency |
| SourceCode/CODE_DOCUMENTATION.md | Function contracts, algorithms and data models |
| TestCases/run_tests.js | Reproducible core tests and differential oracle |
| TestCases/test_results.json / .csv | Actual executed outcomes and environment |
| TestCases/manual_trace.json | Complete machine and worked example |
| TestCases/browser_checks.js | Optional UI tests and screenshot capture |
| TestCases/browser_check_status.json | Explicit browser-verification status |
| TestCases/example_inputs.json | Example patterns, inputs and expected status |
| Screenshots/ | Real terminal captures of recorded engine output |

## Testing
Run the core suite from the package root:
```sh
node TestCases/run_tests.js
```
Alternatively, from SourceCode run `npm test`; no npm install is needed for this command.
Expected summary: 44/44 named cases, 10/10 invariants, and 3810/3810 differential checks.
Any failure produces a nonzero exit code and appears in the `failures` array.
The suite rewrites test_results.json, test_results.csv and manual_trace.json with current results.
Comparisons cover 30 expressions and all 127 binary strings of lengths 0 through 6.
This finite check is evidence of correctness, not a proof for all regular expressions.

Optional browser verification from SourceCode:
```sh
npm install
npx playwright install chromium
npm run test:browser
```
This runs against the local HTML file, writes browser_results.json and produces screenshots.
An optional `REGEX_BROWSER_PATH` environment variable can point to an existing browser executable.
Browser automation was not completed in the preparation environment. Do not describe it as passed.

## Limits and troubleshooting
- Maximum pattern length: 160 UTF-16 characters. Maximum test string: 200 a/b symbols.
- Maximum parenthesis nesting: 32. Oversized values produce limit_error.
- Whitespace, +, ?, ., classes, anchors, escapes and backreferences are unsupported.
- Empty expressions, empty alternatives/groups and repeated stars are syntax errors.
- ε is a pattern token. Blank test input represents the empty string.
- A matching prefix is insufficient: the complete string must match.
- An absent transition produces an empty active-state set, which propagates to rejection.
- No trap state is silently added. No DFA conversion or minimization is included.
- If Node is unavailable, use the browser interface. If a test command says a module is missing,
  check that the whole ZIP was extracted and that the optional browser dependencies are installed.

## Team contributions and attribution
Individual student task allocations are left for the members to confirm in the report.
The code and documentation were prepared with AI assistance and require team review before submission.
No external implementation code, frameworks, icon packs or fonts are bundled.
The Thompson method is based on standard automata theory. See ATTRIBUTION.md.
