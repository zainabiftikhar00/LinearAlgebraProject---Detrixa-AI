export type Matrix = number[][];
export type Step = { title: string; expression: string; explanation: string };

export function validateMatrix(matrix: Matrix): string | null {
  const n = matrix.length;
  if (n !== 2 && n !== 3) return "Choose a 2×2 or 3×3 matrix.";
  if (matrix.some(row => row.length !== n)) return "The matrix must be square.";
  if (matrix.some(row => row.some(v => !Number.isFinite(v)))) return "Every cell must contain a valid finite number.";
  if (matrix.some(row => row.some(v => Math.abs(v) > 1e9))) return "Please use values between -1,000,000,000 and 1,000,000,000.";
  return null;
}

export function determinant(matrix: Matrix): number {
  const error = validateMatrix(matrix);
  if (error) throw new Error(error);
  if (matrix.length === 2) return matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  const [[a,b,c],[d,e,f],[g,h,i]] = matrix;
  return a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g);
}

export function solveSteps(m: Matrix): Step[] {
  const error = validateMatrix(m);
  if (error) throw new Error(error);
  if (m.length === 2) {
    const [[a,b],[c,d]] = m;
    return [
      { title: "Start with the 2×2 determinant formula", expression: "|A| = ad − bc", explanation: "For a 2×2 matrix, multiply the main diagonal, then subtract the product of the other diagonal." },
      { title: "Substitute the matrix entries", expression: `|A| = (${a})(${d}) − (${b})(${c})`, explanation: "Replace a, b, c and d with the values in their positions." },
      { title: "Calculate both products", expression: `|A| = ${a*d} − ${b*c}`, explanation: "Multiply each pair before subtracting." },
      { title: "Final determinant", expression: `|A| = ${a*d-b*c}`, explanation: "Subtract the second product from the first." }
    ];
  }
  const [[a,b,c],[d,e,f],[g,h,i]] = m;
  const p1 = a*(e*i-f*h), p2 = -b*(d*i-f*g), p3 = c*(d*h-e*g);
  return [
    { title: "Use cofactor expansion along the first row", expression: "|A| = a(ei − fh) − b(di − fg) + c(dh − eg)", explanation: "For a 3×3 matrix, expand across one row. The signs across the first row are +, −, +." },
    { title: "Substitute the entries", expression: `|A| = (${a})[(${e})(${i}) − (${f})(${h})] − (${b})[(${d})(${i}) − (${f})(${g})] + (${c})[(${d})(${h}) − (${e})(${g})]`, explanation: "Each bracket is a 2×2 minor determinant." },
    { title: "Evaluate the three terms", expression: `|A| = ${p1} ${p2 < 0 ? "−" : "+"} ${Math.abs(p2)} ${p3 < 0 ? "−" : "+"} ${Math.abs(p3)}`, explanation: "Calculate each 2×2 minor, multiply by its first-row coefficient, and apply the alternating signs." },
    { title: "Final determinant", expression: `|A| = ${p1+p2+p3}`, explanation: "Combine the signed terms. This is the determinant of the matrix." }
  ];
}

export function randomMatrix(size: 2 | 3, min = -5, max = 5): Matrix {
  return Array.from({length:size}, () => Array.from({length:size}, () => Math.floor(Math.random()*(max-min+1))+min));
}
