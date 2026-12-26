const assert=require('node:assert/strict');
const {analyzeMatrix:a,parseCell}=require('../lib/complex-determinants.ts');
for(const [m,v] of [[[[3,2],[1,4]],10],[[[1,2,3],[0,4,5],[1,0,6]],22],[[['2+i',3],[1,'4-i']],'6+2i'],[[['1+i',2,3],[0,'2-i',4],[0,0,'3+i']],'8+6i'],[[['i',0],[0,'i']],'-1'],[[['i',1],[1,'-i']],'0']]) {const r=a(m);assert.equal(r.value,v);assert.equal(r.steps.at(-1).expression,`|A| = ${v}`);}
for(const v of ['bad','','Infinity','2+3','1e99'])assert.throws(()=>parseCell(v));
assert.deepEqual(parseCell('-2.5 + .3i'),{re:-2.5,im:.3});
console.log('Complex calculator checks passed');
