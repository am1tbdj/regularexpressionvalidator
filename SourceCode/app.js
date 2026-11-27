'use strict';
// UI controller. All user-controlled values use textContent, never HTML interpolation.
const byId = id => document.getElementById(id);
let lastResult = null, selectedStep = 0;
const examples = {
  accepted: ['(a|b)*abb', 'aababb'], rejected: ['(a|b)*abb', 'aabab'],
  empty: ['a*', ''], invalid: ['a|', 'a']
};

/** Create text-only DOM element, avoiding HTML interpretation of user input. */
function element(tag, text, cls) { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; }

/** Update highlighted trace row and step controls; no change to simulation semantics. */
function selectStep(step) {
  selectedStep = step;
  byId('trace').querySelectorAll('tbody tr').forEach((row, i) => row.classList.toggle('selected', i === step));
  byId('previous').disabled = step === 0;
  byId('next').disabled = step === lastResult.trace.length - 1;
  byId('step-label').textContent = 'Step ' + step + ' of ' + (lastResult.trace.length - 1);
}

/** Execute the shared core, render status/diagnostics and reveal details only on a valid run. */
function run() {
  lastResult = RegexValidator.validate(byId('pattern').value, byId('test-string').value);
  const r = lastResult, panel = byId('result'); panel.replaceChildren();
  byId('details').hidden = !r.nfa;
  const box = element('div', '', 'result-box' + (r.status.endsWith('error') ? ' error' : r.status === 'rejected' ? ' no-match' : ''));
  const titles = { accepted: 'ACCEPTED', rejected: 'REJECTED', syntax_error: 'SYNTAX ERROR', input_error: 'INPUT ERROR', limit_error: 'LIMIT EXCEEDED' };
  box.append(element('p', titles[r.status], 'status ' + r.status));
  box.append(element('p', 'Expression syntax: ' + (r.syntaxValid ? 'VALID' : r.status === 'limit_error' ? 'NOT EVALUATED' : 'INVALID')));
  if (!r.nfa) {
    box.append(element('p', r.message));
    box.append(element('p', 'Position ' + r.position + ' (one-based; end of input may be length + 1).', 'metrics'));
    panel.append(box); return;
  }
  box.append(element('p', r.accepted ? 'The complete string belongs to the language of this expression.' : 'The complete string does not belong to the language of this expression.'));
  box.append(element('p', 'Input: ' + (r.input || 'ε (empty string)') + ' · ' + r.nfa.states.length + ' NFA states · ' + r.input.length + ' symbols consumed', 'metrics'));
  panel.append(box);
  const body = byId('trace').querySelector('tbody'); body.replaceChildren();
  for (const t of r.trace) {
    const row = document.createElement('tr');
    for (const value of [t.step, t.symbol, t.active.map(s => 'q' + s).join(', ') || '∅', t.accepting ? 'Yes' : 'No']) row.append(element('td', String(value)));
    body.append(row);
  }
  byId('ast').textContent = JSON.stringify(r.ast, null, 2);
  byId('nfa-summary').textContent = 'Start: q' + r.nfa.start + ' · Final: q' + r.nfa.final + '. ε transitions consume no symbol.';
  const transitions = byId('transitions').querySelector('tbody'); transitions.replaceChildren();
  r.nfa.states.forEach((edges, from) => edges.forEach(edge => {
    const row = document.createElement('tr');
    for (const value of ['q' + from, edge.symbol === null ? 'ε' : edge.symbol, 'q' + edge.to]) row.append(element('td', value));
    transitions.append(row);
  }));
  selectStep(0);
}

byId('validator-form').addEventListener('submit', e => { e.preventDefault(); run(); });
document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const [pattern, input] = examples[button.dataset.example]; byId('pattern').value = pattern; byId('test-string').value = input; run();
}));
byId('previous').addEventListener('click', () => selectStep(Math.max(0, selectedStep - 1)));
byId('next').addEventListener('click', () => selectStep(Math.min(lastResult.trace.length - 1, selectedStep + 1)));
byId('reset').addEventListener('click', () => {
  byId('pattern').value = ''; byId('test-string').value = ''; byId('details').hidden = true;
  byId('result').replaceChildren(element('p', 'Enter an expression and select Validate.', 'empty')); lastResult = null; byId('pattern').focus();
});
byId('export').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(lastResult, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'regex_validation_result.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
