'use strict';
/** Reproducible tests: named cases, structural invariants, bounded differential checks. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { performance } = require('node:perf_hooks');
const { validate, Parser, buildNFA, epsilonClosure, simulate, LIMITS } = require('../SourceCode/core.js');
const cases = [
  ['T01','Suffix acceptance','(a|b)*abb','aababb','accepted'],
  ['T02','Suffix rejection','(a|b)*abb','aabab','rejected'],
  ['T03','Star accepts empty','a*','','accepted'],
  ['T04','Concatenation rejects empty','ab','','rejected'],
  ['T05','Missing union operand','a|','a','syntax_error',3],
  ['T06','Missing parenthesis','(ab','ab','syntax_error',4],
  ['T07','Repeated star','a**','a','syntax_error',3],
  ['T08','Unknown input symbol','ab','ac','input_error',2],
  ['T09','Empty pattern','','a','syntax_error',1],
  ['T10','Literal acceptance','a','a','accepted'],
  ['T11','Literal rejection','a','b','rejected'],
  ['T12','Full match only','a','aa','rejected'],
  ['T13','Union left branch','a|b','a','accepted'],
  ['T14','Union right branch','a|b','b','accepted'],
  ['T15','Concatenation precedence','a|bb','bb','accepted'],
  ['T16','Precedence rejection','a|bb','ab','rejected'],
  ['T17','Grouped repetition','(ab)*','abab','accepted'],
  ['T18','Grouped rejection','(ab)*','aba','rejected'],
  ['T19','Explicit epsilon','ε','','accepted'],
  ['T20','Epsilon rejects symbols','ε','a','rejected'],
  ['T21','Nullable union','a|ε','','accepted'],
  ['T22','Epsilon concatenation','aεb','ab','accepted'],
  ['T23','Epsilon cycle termination','(ε|a)*','aaa','accepted'],
  ['T24','Nested star','(a*)*','aaa','accepted'],
  ['T25','Empty group','()','','syntax_error',2],
  ['T26','Leading union','|a','a','syntax_error',1],
  ['T27','Leading star','*a','a','syntax_error',1],
  ['T28','Extra closing parenthesis','ab)','ab','syntax_error',3],
  ['T29','Unsupported plus','a+','a','syntax_error',2],
  ['T30','Pattern whitespace','a b','ab','syntax_error',2],
  ['T31','Input whitespace','ab','a b','input_error',2],
  ['T32','Literal epsilon in test field','ε','ε','input_error',1],
  ['T33','Case sensitivity','A','a','syntax_error',1],
  ['T34','Pattern size boundary','a'.repeat(160),'a'.repeat(160),'accepted'],
  ['T35','Pattern size overflow','a'.repeat(161),'','limit_error',161],
  ['T36','Input size boundary','a*','a'.repeat(200),'accepted'],
  ['T37','Input size overflow','a*','a'.repeat(201),'limit_error',201],
  ['T38','Group depth boundary','('.repeat(32)+'a'+')'.repeat(32),'a','accepted'],
  ['T39','Group depth overflow','('.repeat(33)+'a'+')'.repeat(33),'a','limit_error',33],
  ['T40','Empty active-state propagation','ab','bbb','rejected'],
  ['T41','Star and union precedence','ab*|b','abbb','accepted'],
  ['T42','Epsilon star','ε*','','accepted'],
  ['T43','Multiple alternatives','a|b|ab','ab','accepted'],
  ['T44','Nested nullable expression','((a|ε)b)*','babb','accepted']
];
const results = [], failures = [];
for (const [id,feature,pattern,input,expected,position] of cases) {
  const result = validate(pattern,input);
  const pass = result.status === expected && (position === undefined || result.position === position);
  const row = {id,feature,pattern,input,expected,actual:result.status,expectedPosition:position || null,actualPosition:result.position || null,status:pass?'PASS':'FAIL'};
  results.push(row); if (!pass) failures.push(row);
}
let invariantCount=0;
function invariant(name,fn) { try { fn(); invariantCount++; } catch(error) {failures.push({name,message:error.message});} }
const machine=buildNFA(new Parser('(a|b)*abb').parse());
invariant('Closure contains seeds',()=>assert(epsilonClosure(machine,[machine.start]).has(machine.start)));
invariant('Closure idempotent',()=>{const s=epsilonClosure(machine,[machine.start]);assert.deepEqual(epsilonClosure(machine,s),s);});
invariant('All destinations exist',()=>{for(const edges of machine.states)for(const edge of edges)assert(edge.to>=0&&edge.to<machine.states.length);});
invariant('Trace contains initial state set',()=>assert.equal(simulate(machine,'aababb').trace.length,7));
invariant('Trace has exact initial closure',()=>assert.deepEqual(simulate(machine,'').trace[0].active,[...epsilonClosure(machine,[machine.start])].sort((a,b)=>a-b)));
invariant('Final trace matches acceptance',()=>{const r=simulate(machine,'aababb');assert.equal(r.trace.at(-1).accepting,r.accepted);});
invariant('No-trace mode matches trace mode',()=>{assert.equal(simulate(machine,'aababb',false).accepted,true);assert.deepEqual(simulate(machine,'aababb',false).trace,[]);});
invariant('Wrong argument types throw',()=>assert.throws(()=>validate(42,'a'),TypeError));
invariant('Empty active set remains empty',()=>{const r=validate('a','bbb');assert(r.trace.slice(1).every(t=>t.active.length===0));});
invariant('Expected NFA size for suffix example',()=>assert.equal(machine.states.length,14));

// Independent membership oracle: native ECMAScript engine, only AFTER our grammar validation.
// Replace the explicit epsilon token by an empty group; anchor the complete pattern.
const patterns=['a','b','ε','a*','b*','ε*','ab','ba','a|b','a|ε','(ab)*','(a|b)*','(a|b)*abb','a|bb','ab*','(a*)*','(ε|a)*','aεb','(a|b)(a|b)','((a|ε)b)*','(ab|ba)*','(a|ε)(b|ε)','(a|b)*a(a|b)','a*b*','(a|bb)*','(ab)*|b*','a(b|ε)a','(εε)*','(a|b)*ab(a|b)*','(a|b|ε)*'];
let words=[''];for(let len=1;len<=6;len++)for(let value=0;value<2**len;value++)words.push(value.toString(2).padStart(len,'0').replaceAll('0','a').replaceAll('1','b'));
let differentialCount=0, differentialFailures=0;
for(const pattern of patterns) {
  const regex=new RegExp('^(?:'+pattern.replaceAll('ε','(?:)')+')$');
  for(const input of words) {const result=validate(pattern,input,false);differentialCount++;if(result.accepted!==regex.test(input)){differentialFailures++;failures.push({pattern,input,status:result.status,expected:regex.test(input)});}}
}
const lengths=[0,25,50,100,200],benchmark=[];
for(const n of lengths){const start=performance.now();for(let i=0;i<200;i++)simulate(machine,'a'.repeat(n),false);benchmark.push({inputLength:n,repetitions:200,totalMs:Number((performance.now()-start).toFixed(3))});}
const report={executedAt:new Date().toISOString(),node:process.version,platform:os.platform(),arch:os.arch(),limits:LIMITS,namedTotal:cases.length,namedPassed:results.filter(r=>r.status==='PASS').length,invariantTotal:10,invariantPassed:invariantCount,differentialPatterns:patterns.length,differentialStrings:words.length,differentialTotal:differentialCount,differentialFailures,benchmark,results,failures};
fs.writeFileSync(path.join(__dirname,'test_results.json'),JSON.stringify(report,null,2));
const columns=['id','feature','pattern','input','expected','actual','expectedPosition','actualPosition','status'];
function csv(value){return '"'+String(value??'').replaceAll('"','""')+'"';}
fs.writeFileSync(path.join(__dirname,'test_results.csv'),[columns.map(csv).join(','),...results.map(row=>columns.map(c=>csv(row[c])).join(','))].join('\n')+'\n');
fs.writeFileSync(path.join(__dirname,'manual_trace.json'),JSON.stringify(validate('(a|b)*abb','aababb'),null,2));
console.log(JSON.stringify({named:report.namedPassed+'/'+report.namedTotal,invariants:invariantCount+'/10',differential:differentialCount-differentialFailures+'/'+differentialCount,failures,environment:{node:process.version,platform:os.platform()}},null,2));
if(failures.length)process.exitCode=1;
