const assert = require('node:assert/strict');
const {determinant, solveSteps, randomMatrix}=require('../lib/determinants.ts');
assert.equal(determinant([[3,2],[1,4]]),10);
assert.equal(determinant([[1,2,3],[0,4,5],[1,0,6]]),22);
assert.equal(determinant([[1,2],[2,4]]),0);
assert.equal(determinant([[0,1],[1,0]]),-1);
assert.throws(()=>determinant([[1,2],[3]]));
assert.throws(()=>determinant([[Infinity,2],[3,4]]));
for(let i=0;i<100;i++){const m=randomMatrix(3); const [[a,b,c],[d,e,f],[g,h,j]]=m; const expected=a*e*j+b*f*g+c*d*h-c*e*g-b*d*j-a*f*h; assert.equal(determinant(m),expected); assert.equal(solveSteps(m).at(-1).expression,`|A| = ${expected}`);}
console.log('106 determinant checks passed (plus 100 step checks).');
