
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { determinant, solveSteps, randomMatrix } from "@/lib/determinants";

const schema = z.object({
  message: z.string().min(1).max(2000),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    text: z.string().max(12000)
  })).max(20).optional().default([]),
  matrix: z.array(z.array(z.number().finite().min(-1e9).max(1e9))).optional().refine(
    value => !value || ((value.length === 2 || value.length === 3) && value.every(row => row.length === value.length)),
    "Matrix must be square and have size 2 or 3."
  ),
  answer: z.number().optional(),
  mode: z.enum(["explain", "hint", "check", "practice", "general"]).default("general")
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json().catch(() => null));

    let matrix: number[][] | undefined;
    let det: number | undefined;
    let steps: ReturnType<typeof solveSteps> | undefined;

    let mathContext = "No matrix has been selected.";

    if (body.matrix) {
      matrix = body.matrix;
      det = determinant(matrix);
      steps = solveSteps(matrix);

      mathContext = `
Current matrix:
${JSON.stringify(matrix)}

Verified determinant:
${det}

Verified calculation steps:
${steps.map((s, i) =>
  `${i + 1}. ${s.title}: ${s.expression}. ${s.explanation}`
).join("\n")}

${body.answer !== undefined
  ? `Student answer: ${body.answer}. ${Math.abs(body.answer - det) < 1e-9 ? "Correct." : "Incorrect."}`
  : ""}
`;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    const offline = (reason: string) => NextResponse.json({
      reply: fallback(body.message, matrix, det, steps, body.mode),
      source: "Local tutor", notice: reason
    });
    if (!apiKey || apiKey === "your_gemini_api_key_here") return offline("Gemini is not configured.");
    const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim().replace(/^models\//, "");

    const prompt = `
You are a helpful AI tutor and general-purpose assistant. Answer the user's actual question across subjects. You are not limited to determinants.

Your job is to answer the STUDENT'S ACTUAL MESSAGE.

IMPORTANT CONVERSATION RULES:

1. Always understand the student's message before answering.
2. Do NOT automatically explain the complete matrix solution in every response.
3. If the student says hello or greets you, respond with a short greeting.
4. If the student says they are confused, ask which step or concept is confusing.
5. If the student asks WHY something happens, explain the mathematical reason.
6. If the student asks for a hint, give a hint without revealing the complete answer.
7. If the student asks to explain the solution, explain it step by step.
8. If the student asks to check an answer, check it using the verified calculation.
9. If the student asks a general mathematics question, answer that question directly.
10. Do not repeat the same explanation when the student asks a different question.
11. Use simple language suitable for someone learning determinants for the first time.
12. Never invent calculations or change the verified determinant.
13. For questions outside determinants, answer normally and do not force determinant content into the reply.
14. If you do not know something or the question is ambiguous, say so or ask a concise clarifying question.

MATHEMATICS RULES:

For 2x2 matrices:
- Explain ad - bc.
- Show both diagonal products.
- Explain the subtraction.

For 3x3 matrices:
- Explain cofactor expansion.
- Explain the +, -, + sign pattern when expanding along the first row.
- Show the arithmetic step by step.

CURRENT MATHEMATICAL CONTEXT:

${mathContext}

RECENT CONVERSATION:
${body.history.map(turn => `${turn.role === "assistant" ? "Tutor" : "Student"}: ${turn.text}`).join("\n") || "No earlier messages."}

STUDENT'S REQUESTED MODE:
${body.mode}

STUDENT'S ACTUAL MESSAGE:
"${body.message}"

Now respond ONLY to what the student is asking.

Use the matrix context when it is relevant, but do not force a matrix explanation into an unrelated conversation.

Keep the answer clear, conversational, and beginner-friendly.
`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 4096
            }
          }),
          signal: AbortSignal.timeout(60000)
        }
      );

      if (!response.ok) {
        console.error("Gemini API error:", response.status);

        const errorMessage = response.status === 503
          ? "Gemini is currently experiencing high demand (503). Please try again shortly."
          : response.status === 429
            ? "Gemini's request limit has been reached (429). Please wait and try again."
            : response.status === 401 || response.status === 403
              ? "Gemini rejected the API key (401/403). Check that GEMINI_API_KEY is valid and enabled for the Gemini API."
              : response.status === 404
                ? "Gemini could not find the configured model (404). Check GEMINI_MODEL in .env.local."
                : `Gemini request failed (HTTP ${response.status}). Please try again.`;

        return offline(errorMessage);
      }

      const data = await response.json();

      const reply = data.candidates?.[0]?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text || "")
        .join("\n");

      if (!reply?.trim()) {
        return offline("Gemini returned no answer.");
      }

      return NextResponse.json({
        reply,
        source: "Gemini"
      });

    } catch (error) {
      console.error("Gemini request failed:", error);

      return offline("Could not reach Gemini. Check your connection and try again.");
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request. Check your message and matrix values." },
        { status: 400 }
      );
    }

    console.error("Tutor API error:", error);

    return NextResponse.json(
      { error: "The tutor could not process that request. Please try again." },
      { status: 500 }
    );
  }
}

function fallback(
  message: string,
  matrix?: number[][],
  det?: number,
  steps?: ReturnType<typeof solveSteps>,
  mode = "general"
): string {

  const q = message.toLowerCase().trim();

  if (mode === "practice" || q.includes("practice question")) {
    const m = randomMatrix(matrix?.length === 3 ? 3 : 2);
    return `Find the determinant of this matrix:\n\n${formatMatrix(m)}\n\nTry it yourself, then enter the matrix in the calculator to verify your answer.`;
  }

  // 1. Handle greetings first.
  if (/^(hi|hello|hey|heyy|good morning|good afternoon|good evening)[!. ]*$/i.test(q)) {
    return "Hello! I'm your Determinant AI Tutor. What would you like help with today? You can ask me about determinant formulas, calculations, or any step you find confusing.";
  }

  // 2. Handle confusion.
  if (
    q.includes("confused") ||
    q.includes("don't understand") ||
    q.includes("do not understand") ||
    q.includes("not clear") ||
    q.includes("explain again")
  ) {
    return "That's okay. We can go through it slowly. Which part is confusing you: the formula, identifying the matrix values, multiplication, subtraction, or something else? Tell me the step and I'll explain it with a simple example.";
  }

  // 3. Handle hints.
  if (mode === "hint" || q.includes("give me a hint")) {
    if (!matrix) {
      return "First identify the size of your matrix. For a 2x2 matrix, use ad - bc. For a 3x3 matrix, you can use cofactor expansion with the sign pattern +, -, +.";
    }

    if (matrix.length === 2) {
      return `For your matrix:

${formatMatrix(matrix)}

Use the formula:

det(A) = ad - bc

First multiply the top-left value by the bottom-right value. Then multiply the top-right value by the bottom-left value.

Subtract the second product from the first. Try it yourself!`;
    }

    return `For your matrix:

${formatMatrix(matrix)}

Try expanding along the first row.

Remember the signs:

+  -  +

Each element in the first row is multiplied by its corresponding 2x2 minor. Start with the first element.`;
  }

  // 4. Handle general questions without a matrix.
  if (!matrix || det === undefined || !steps) {

    if (q.includes("formula") || q.includes("2x2")) {
      return `THE 2x2 DETERMINANT FORMULA

For a matrix:

| a  b |
| c  d |

The formula is:

det(A) = ad - bc

1. Multiply a by d.
2. Multiply b by c.
3. Subtract the second product from the first.

Remember: multiplication first, subtraction second.`;
    }

    if (q.includes("3x3") || q.includes("sarrus")) {
      return `THE 3x3 DETERMINANT

One method is cofactor expansion along the first row.

The formula is:

det(A) = a(ei - fh) - b(di - fg) + c(dh - eg)

The signs are:

+  -  +

Each bracket is a 2x2 determinant.`;
    }

    if (q.includes("zero") || q.includes("singular")) {
      return `WHAT DOES A ZERO DETERMINANT MEAN?

If det(A) = 0, the matrix is called singular.

This means:
1. The matrix does not have an inverse.
2. Its rows or columns are linearly dependent.

A non-zero determinant means the square matrix is invertible.`;
    }

    return `I can help you learn determinants from the beginning.

You can ask me about:
- 2x2 and 3x3 determinant formulas.
- Cofactor expansion.
- Minors and cofactors.
- Properties of determinants.
- Singular and non-singular matrices.
- Solving calculations step by step.

What would you like to learn?`;
  }

  const n = matrix.length;

  // 5. Answer questions about the matrix before giving a full solution.

  if (
    q.includes("why") ||
    q.includes("how come") ||
    q.includes("what does") ||
    q.includes("what is the reason")
  ) {
    if (n === 2 && (q.includes("subtract") || q.includes("minus"))) {
      return `WHY DO WE SUBTRACT?

For your matrix:

${formatMatrix(matrix)}

The determinant formula is:

det(A) = ad - bc

We subtract because this is how the determinant is mathematically defined for a 2x2 matrix.

For your values:

Main diagonal: ${matrix[0][0]} × ${matrix[1][1]} = ${matrix[0][0] * matrix[1][1]}

Other diagonal: ${matrix[0][1]} × ${matrix[1][0]} = ${matrix[0][1] * matrix[1][0]}

We subtract the second product from the first.

Remember: ad - bc, not ad + bc.`;
    }

    if (n === 2 && (q.includes("zero") || q.includes("0"))) {
      return `A zero entry does not automatically make the determinant zero.

For your matrix:

${formatMatrix(matrix)}

The determinant is calculated using:

ad - bc

Even if one entry is zero, the other diagonal product may still be non-zero.

The final determinant depends on both products.`;
    }
  }

  // 6. Generate the complete solution only when requested.
  const wantsExplanation =
    q.includes("explain") ||
    q.includes("solution") ||
    q.includes("step by step") ||
    q.includes("calculate") ||
    q.includes("solve");

  if (!wantsExplanation && mode === "general" && !q.includes("check")) {
    return `I can help with your question about this matrix:

${formatMatrix(matrix)}

The verified determinant is ${det}.

Could you tell me exactly what you want to understand? For example, the formula, the multiplication, the subtraction, or why the determinant has this value?`;
  }

  let explanation = `MATRIX SOLUTION

Your matrix:

${formatMatrix(matrix)}

The verified determinant is:

det(A) = ${det}

`;

  if (n === 2) {
    const a = matrix[0][0];
    const b = matrix[0][1];
    const c = matrix[1][0];
    const d = matrix[1][1];

    const firstProduct = a * d;
    const secondProduct = b * c;

    explanation += `STEP 1: Write the formula

det(A) = ad - bc

STEP 2: Identify the values

a = ${a}
b = ${b}
c = ${c}
d = ${d}

STEP 3: Substitute

det(A) = (${a})(${d}) - (${b})(${c})

STEP 4: Multiply

Main diagonal: ${a} × ${d} = ${firstProduct}
Other diagonal: ${b} × ${c} = ${secondProduct}

STEP 5: Subtract

det(A) = ${firstProduct} - ${secondProduct}
det(A) = ${det}

FINAL ANSWER: ${det}`;
  } else {
    explanation += `STEP-BY-STEP CALCULATION

`;

    steps.forEach((step, index) => {
      explanation += `STEP ${index + 1}: ${step.title}

${step.expression}

Explanation: ${step.explanation}

`;
    });

    explanation += `Remember the cofactor sign pattern +, -, + when expanding along the first row.`;
  }

  if (mode === "check" || q.includes("check")) {
    explanation += `

ANSWER CHECK

The verified determinant is ${det}.

Compare your answer with this value.`;
  }

  return explanation;
}

function formatMatrix(matrix: number[][]): string {
  return matrix
    .map(row => "| " + row.join("   ") + " |")
    .join("\n");
}

