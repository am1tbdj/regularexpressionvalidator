/* Original project implementation. Classical regex subset; no native regex matching. */
(function (root) {
  'use strict';
  const LIMITS = Object.freeze({ pattern: 160, input: 200, depth: 32 });

  /** Diagnostic with category and one-based source position (length+1 means EOF). */
  class ValidationError extends Error {
    constructor(message, category, position) {
      super(message);
      this.name = 'ValidationError';
      this.category = category;
      this.position = position;
    }
  }

  /** Recursive-descent parser. Input: pattern string. Output: AST. Throws ValidationError. */
  class Parser {
    constructor(pattern) { this.pattern = pattern; this.i = 0; this.depth = 0; }
    peek() { return this.pattern[this.i]; }
    error(message) { throw new ValidationError(message, 'syntax_error', this.i + 1); }
    atomStarts() { return ['a', 'b', 'ε', '('].includes(this.peek()); }
    parse() {
      if (typeof this.pattern !== 'string') throw new TypeError('Pattern must be a string.');
      if (this.pattern.length > LIMITS.pattern) throw new ValidationError('Pattern exceeds 160 characters.', 'limit_error', 161);
      for (let j = 0; j < this.pattern.length; j++) {
        if (!['a', 'b', 'ε', '|', '*', '(', ')'].includes(this.pattern[j])) {
          throw new ValidationError('Unsupported pattern symbol ' + JSON.stringify(this.pattern[j]) + '.', 'syntax_error', j + 1);
        }
      }
      const ast = this.expression();
      if (this.peek() !== undefined) this.error(this.peek() === '*' ? 'Repeated or misplaced star.' : 'Unexpected token ' + this.peek() + '.');
      return ast;
    }
    expression() {
      let node = this.term();
      while (this.peek() === '|') { this.i++; node = { type: 'union', left: node, right: this.term() }; }
      return node;
    }
    term() {
      let node = this.factor();
      while (this.atomStarts()) node = { type: 'concat', left: node, right: this.factor() };
      return node;
    }
    factor() {
      let node = this.atom();
      if (this.peek() === '*') { this.i++; node = { type: 'star', child: node }; }
      return node;
    }
    atom() {
      const token = this.peek();
      if (token === 'a' || token === 'b') { this.i++; return { type: 'literal', value: token }; }
      if (token === 'ε') { this.i++; return { type: 'epsilon' }; }
      if (token === '(') {
        if (++this.depth > LIMITS.depth) throw new ValidationError('Nesting exceeds 32 groups.', 'limit_error', this.i + 1);
        this.i++;
        const node = this.expression();
        if (this.peek() !== ')') this.error('Expected closing parenthesis ).');
        this.i++; this.depth--;
        return node;
      }
      this.error('Expected a, b, ε, or a parenthesized expression.');
    }
  }

  /** Build an epsilon-NFA from a parser-generated AST, returning {states,start,final}. */
  function buildNFA(ast) {
    const states = [];
    function state() { states.push([]); return states.length - 1; }
    function edge(from, symbol, to) { states[from].push({ symbol, to }); }
    function fragment(node) {
      if (node.type === 'literal' || node.type === 'epsilon') {
        const start = state(), final = state();
        edge(start, node.type === 'epsilon' ? null : node.value, final);
        return { start, final };
      }
      if (node.type === 'concat') {
        const left = fragment(node.left), right = fragment(node.right);
        edge(left.final, null, right.start);
        return { start: left.start, final: right.final };
      }
      if (node.type === 'union') {
        const start = state(), left = fragment(node.left), right = fragment(node.right), final = state();
        edge(start, null, left.start); edge(start, null, right.start);
        edge(left.final, null, final); edge(right.final, null, final);
        return { start, final };
      }
      if (node.type === 'star') {
        const start = state(), child = fragment(node.child), final = state();
        edge(start, null, child.start); edge(start, null, final);
        edge(child.final, null, child.start); edge(child.final, null, final);
        return { start, final };
      }
      throw new TypeError('Unknown AST node. Only pass an AST produced by Parser.');
    }
    return { ...fragment(ast), states };
  }

  /** Return Set of all states reachable from seeds by zero or more null/epsilon edges. */
  function epsilonClosure(nfa, seeds) {
    const visited = new Set(seeds), stack = [...seeds];
    while (stack.length) {
      const current = stack.pop();
      for (const edge of nfa.states[current]) {
        if (edge.symbol === null && !visited.has(edge.to)) { visited.add(edge.to); stack.push(edge.to); }
      }
    }
    return visited;
  }

  /** One labelled transition from a state Set; returns a new Set without epsilon closure. */
  function move(nfa, states, symbol) {
    const next = new Set();
    for (const current of states) for (const edge of nfa.states[current]) if (edge.symbol === symbol) next.add(edge.to);
    return next;
  }

  /** Full-string NFA simulation. Blank input is epsilon. Optional trace uses O(nm) space. */
  function simulate(nfa, input, recordTrace = true) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (input.length > LIMITS.input) throw new ValidationError('Input exceeds 200 characters.', 'limit_error', 201);
    for (let i = 0; i < input.length; i++) if (input[i] !== 'a' && input[i] !== 'b') {
      throw new ValidationError('Input symbol ' + JSON.stringify(input[i]) + ' is outside {a, b}. Leave input blank for ε.', 'input_error', i + 1);
    }
    let current = epsilonClosure(nfa, [nfa.start]);
    const trace = [];
    // Numeric sort makes evidence stable across runs; it is not needed for recognition.
    function save(step, symbol) { if (recordTrace) trace.push({ step, symbol, active: [...current].sort((a, b) => a - b), accepting: current.has(nfa.final) }); }
    save(0, 'ε');
    for (let i = 0; i < input.length; i++) {
      current = epsilonClosure(nfa, move(nfa, current, input[i]));
      save(i + 1, input[i]);
    }
    return { accepted: current.has(nfa.final), trace };
  }

  /** Public UI/CLI API. Returns diagnostics as data; throws only on wrong argument types. */
  function validate(pattern, input = '', recordTrace = true) {
    let syntaxValid = false;
    try {
      const ast = new Parser(pattern).parse();
      syntaxValid = true;
      const nfa = buildNFA(ast), result = simulate(nfa, input, recordTrace);
      return { status: result.accepted ? 'accepted' : 'rejected', syntaxValid, pattern, input, ast, nfa, ...result };
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
      return { status: error.category, syntaxValid, pattern, input, message: error.message, position: error.position };
    }
  }

  const api = { LIMITS, ValidationError, Parser, buildNFA, epsilonClosure, move, simulate, validate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RegexValidator = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
