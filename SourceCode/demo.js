#!/usr/bin/env node
'use strict';
/** Print a compact, reproducible demonstration of core behavior and a complete state trace. */
const {validate}=require('./core.js');
console.log('REGULAR EXPRESSION VALIDATOR - MILESTONE II\n');
for(const [pattern,input] of [['(a|b)*abb','aababb'],['(a|b)*abb','aabab'],['a*',''],['a|','a'],['ab','ac']]) {
  const r=validate(pattern,input);
  console.log('Pattern: '+pattern+'   Input: '+(input||'epsilon (empty)'));
  console.log('Result: '+r.status.toUpperCase()+(r.message?' - '+r.message+' Position '+r.position: ''));
  if(pattern==='(a|b)*abb'&&r.accepted)for(const t of r.trace)console.log('  Step '+t.step+'  '+t.symbol+'  {'+t.active.map(q=>'q'+q).join(', ')+'}  final='+t.accepting);
  console.log('');
}
