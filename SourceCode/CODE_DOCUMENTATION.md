# Source code documentation
## Architecture and data flow
index.html loads core.js before app.js with defer. core.js exports the same public API to
CommonJS (Node) or the browser global RegexValidator. Parsing precedes machine construction.
Input alphabet validation precedes simulation. The UI controller receives a structured result.

## Grammar and assumptions
E ::= T { '|' T }
T ::= F { F }
F ::= A [ '*' ]
A ::= 'a' | 'b' | 'ε' | '(' E ')'
Braces and brackets above are EBNF notation, not supported pattern tokens.
No whitespace is ignored. One-based error positions count the original UTF-16 string.
The EOF position is pattern.length + 1. Because supported tokens are all one UTF-16 code unit,
positions and visible symbol counts agree for every valid input. Unsupported Unicode characters
can span multiple units; positions still refer to UTF-16 offsets.

## core.js contracts
| Function or method | Parameters | Return | Errors and assumptions |
|---|---|---|---|
| ValidationError constructor | message:string, category:string, position:number | Error with fields | position is one-based |
| Parser constructor | pattern:string | Parser with index/depth | parse performs validation |
| Parser.peek | none | current character or undefined | No input consumption |
| Parser.error | message:string | never returns | Throws syntax_error at index+1 |
| Parser.atomStarts | none | boolean | Recognizes a, b, ε and ( |
| Parser.parse | none | AST node | Throws TypeError on non-string; ValidationError on unsupported syntax/limits |
| Parser.expression | none | union AST or term | Parses T followed by zero or more union terms |
| Parser.term | none | concatenation AST or factor | Requires a first factor |
| Parser.factor | none | atom or star AST | At most one immediate star |
| Parser.atom | none | literal/epsilon/group AST | Missing atom, closing group or depth limit throws |
| buildNFA | ast:parser-generated AST | {states,start,final} | Assumes valid AST; unknown node type throws TypeError |
| fragment (private) | ast node | {start,final} | Recursive structural Thompson construction |
| state (private) | none | numeric state ID | Appends empty adjacency list |
| edge (private) | from:number, symbol:a/b/null, to:number | undefined | Assumes existing states |
| epsilonClosure | nfa, seeds:iterable of valid state IDs | Set of reachable states | Assumes valid generated NFA; visited set prevents cycles |
| move | nfa, states:Set, symbol:a/b | Set of destinations | Does not take epsilon closure |
| simulate | nfa, input:string, recordTrace:boolean=true | {accepted:boolean, trace:array} | TypeError for wrong type; input_error or limit_error for invalid text |
| save (private) | step:number, symbol:string | undefined | Adds a snapshot only when trace recording is enabled |
| validate | pattern:string, input:string='', recordTrace:boolean=true | result object | Converts ValidationError into diagnostics; wrong types still throw |

## Data models
AST nodes use type: literal, epsilon, concat, union or star. A literal has value.
Binary operations have left/right. Star has child. Parentheses affect structure but do not need
their own AST node. A machine has a numeric start and final plus an array of adjacency lists.
Each edge is {symbol,to}; null denotes epsilon. Only buildNFA-generated machines are supported
by the simulation API; this API does not validate arbitrary user-authored machine definitions.

Success result: {status:'accepted'|'rejected', syntaxValid:true, pattern, input, ast, nfa,
accepted:boolean, trace:[{step,symbol,active:[state IDs],accepting:boolean}]}.
Error result: {status:'syntax_error'|'input_error'|'limit_error', syntaxValid:boolean,
pattern,input,message,position}. Accepted and rejected are normal results, not exceptions.
For a pattern limit failure, syntaxValid=false means validation did not complete.
For an input error, syntaxValid=true means pattern parsing already succeeded.

## Recognition algorithm
1. Parse the exact expression and require EOF after it.
2. Build equivalent fragments for literal, epsilon, union, concatenation and star.
3. Reject unknown input characters before consuming any input.
4. Start with epsilonClosure({start}).
5. For each symbol c, update S = epsilonClosure(move(S,c)).
6. Accept only if the sole final state belongs to S after all symbols.
The empty state set is valid and propagates to a rejected result. No implicit trap state exists.
The invariant is that S contains exactly the states reachable after the consumed input prefix.

## Complexity
For pattern length m and input length n, parsing and Thompson construction take O(m).
Recognition without recording/sorting a trace takes O(m(n+1)) time and O(m) working space.
A complete stored trace takes O((n+1)m) space. Stable numeric sorting of each trace row can add
O((n+1)m log(m+1)) time. JSON serialization and DOM rendering also depend on output size.
These are asymptotic design bounds, not measured browser latency guarantees.

## app.js contracts
- byId(id:string): returns the DOM element; callers use IDs present in index.html.
- element(tag:string,text:string,cls?:string): returns a text-only HTMLElement; no HTML parsing.
- selectStep(step:number): updates selected trace row and disabled controls; requires a successful
  lastResult and a step within its trace range. UI buttons clamp values before calling it.
- run(): reads the form, invokes validate, and renders results; returns undefined. It hides the
  old trace on any diagnostic. String-valued form fields satisfy the core's argument-type contract.
- Submit handler prevents navigation. Example handlers fill known pattern/input pairs and run.
- Reset clears fields/results, hides details and restores focus.
- Export handler creates a JSON Blob for lastResult and downloads it, then revokes its object URL.
- Previous/next handlers adjust only trace highlighting; they do not recompute the machine.
All values supplied by a user enter the DOM through textContent. Network requests are unnecessary.

## CLI and test documentation
cli.js accepts PATTERN plus optional INPUT, prints JSON, and returns exit code 2 for diagnostics
or invalid argument count. A rejected membership result exits 0 because execution succeeded.
demo.js prints the example trace and four additional outcomes. Neither changes project files.
run_tests.js contains 44 fixed expected cases, 10 invariants, 30 oracle patterns, and all strings
of length 0..6. It writes JSON/CSV evidence and a manual trace; its exit code is 1 on failure.
browser_checks.js requires Playwright and Chromium. It checks examples, reset, controls, export
and layout. It saves PNGs and browser_results.json only after its assertions run successfully.
This optional script has not been recorded as passing in the delivered evidence.
