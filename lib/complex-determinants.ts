import { determinant, solveSteps, type Matrix, type Step } from './determinants';
export type CalculatorMatrix = (number|string)[][];
type C = {re:number; im:number};
const scalar = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
export function parseCell(value:number|string):C {
  const s=String(value).trim().replace(/\u2212/g,'-').replace(/\s+/g,'').toLowerCase();
  let re=0,im=0;
  const real=new RegExp(`^${scalar}$`);
  const pair=new RegExp(`^(${scalar})([+-])((?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)?i$`);
  const m=s.match(pair);
  if(real.test(s)) re=Number(s);
  else if(m){re=Number(m[1]);im=(m[2]==='-'?-1:1)*Number(m[3]||1);}
  else if(s.endsWith('i') && (real.test(s.slice(0,-1)) || ['','+','-'].includes(s.slice(0,-1)))) {const t=s.slice(0,-1);im=t==='-'?-1:t===''||t==='+'?1:Number(t);}
  else throw new Error('Enter a valid number, such as 3, -2.5, i, or 2-3i.');
  if(!Number.isFinite(re)||!Number.isFinite(im)||Math.abs(re)>1e9||Math.abs(im)>1e9) throw new Error('Each real and imaginary component must be finite and within ±1,000,000,000.');
  return {re,im};
}
const add=(a:C,b:C):C=>({re:a.re+b.re,im:a.im+b.im});
const sub=(a:C,b:C):C=>({re:a.re-b.re,im:a.im-b.im});
const mul=(a:C,b:C):C=>({re:a.re*b.re-a.im*b.im,im:a.re*b.im+a.im*b.re});
const num=(v:number)=>String(Number(v.toPrecision(15)));
export function formatComplex(v:C):string {
  const r=Number(num(v.re)), i=Number(num(v.im));
  if(!i)return String(r);
  const term=(Math.abs(i)===1?'':String(Math.abs(i)))+'i';
  return r?`${r}${i<0?'-':'+'}${term}`:`${i<0?'-':''}${term}`;
}
export function analyzeMatrix(matrix:CalculatorMatrix):{value:number|string;steps:Step[];realMatrix:Matrix|null} {
  const n=matrix.length;
  if((n!==2&&n!==3)||matrix.some(row=>row.length!==n))throw new Error('Choose a square 2×2 or 3×3 matrix.');
  const m=matrix.map(row=>row.map(parseCell));
  if(m.every(row=>row.every(v=>v.im===0))){const realMatrix=m.map(row=>row.map(v=>v.re));return {value:determinant(realMatrix),steps:solveSteps(realMatrix),realMatrix};}
  const f=formatComplex, p=(v:C)=>`(${f(v)})`;
  const steps:Step[]=[];
  const push=(title:string,expression:string,explanation:string)=>steps.push({title,expression,explanation});
  let value:C;
  if(n===2){const [[a,b],[c,d]]=m;const x=mul(a,d),y=mul(b,c);value=sub(x,y);
    push('Start with the 2×2 determinant formula','|A| = ad − bc','Use the same determinant formula over complex numbers.');
    push('Substitute the matrix entries',`|A| = ${p(a)}${p(d)} − ${p(b)}${p(c)}`,'Multiply complex numbers using (a+bi)(c+di) = (ac−bd)+(ad+bc)i, since i² = −1.');
    push('Calculate both products',`|A| = ${p(x)} − ${p(y)}`,'Subtract real parts and imaginary parts separately.');
  }else{const [[a,b,c],[d,e,g],[h,j,k]]=m;const x=sub(mul(e,k),mul(g,j)),y=sub(mul(d,k),mul(g,h)),z=sub(mul(d,j),mul(e,h));const u=mul(a,x),v=mul(b,y),w=mul(c,z);value=add(sub(u,v),w);
    push('Use cofactor expansion along the first row','|A| = a(ei − fh) − b(di − fg) + c(dh − eg)','The cofactor signs are +, −, +; i in this formula denotes the bottom-right entry.');
    push('Substitute the entries',`|A| = ${p(a)}[${p(e)}${p(k)} − ${p(g)}${p(j)}] − ${p(b)}[${p(d)}${p(k)} − ${p(g)}${p(h)}] + ${p(c)}[${p(d)}${p(j)} − ${p(e)}${p(h)}]`,'Use complex multiplication with imaginary unit squared equal to −1.');
    push('Evaluate the three minors',`|A| = ${p(a)}${p(x)} − ${p(b)}${p(y)} + ${p(c)}${p(z)}`,'Subtract the real and imaginary components of each minor.');
    push('Evaluate the three terms',`|A| = ${p(u)} − ${p(v)} + ${p(w)}`,'Combine the terms with their cofactor signs.');
  }
  push('Final determinant',`|A| = ${f(value)}`,'Combine real and imaginary parts and simplify.');
  return {value:f(value),steps,realMatrix:null};
}
