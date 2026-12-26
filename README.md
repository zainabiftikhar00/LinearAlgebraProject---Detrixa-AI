# Detrixa AI — Determinant Tutor

An AI-powered educational application designed to simplify learning, calculating, and practicing matrix determinants through interactive tools and step-by-step explanations.

## Features

- Interactive 2×2 and 3×3 determinant calculator.
- Support for real and complex numbers.
- Step-by-step mathematical solutions.
- AI-powered tutor with Google Gemini integration.
- Structured lessons and interactive practice questions.
- Instant answer validation and feedback.
- Learning dashboard and progress tracking.
- Built-in fallback tutor for API unavailability.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack framework |
| React | User interface |
| TypeScript | Application logic and calculations |
| Tailwind CSS | Styling |
| KaTeX | Mathematical rendering |
| Google Gemini API | AI-powered tutoring |
| Local Storage | Progress tracking |

## Getting Started

**1. Clone the repository**

```bash
git clone https://github.com/zainabiftikhar00/LinearAlgebraProject---Detrixa-AI.git
cd LinearAlgebraProject---Detrixa-AI
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure the Gemini API**

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_api_key
```

Get your API key from [Google AI Studio](https://aistudio.google.com/apikey).

The application also supports a built-in fallback tutor without an API key.

**4. Run the application**

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Mathematical Accuracy

Determinant calculations are performed using deterministic mathematical algorithms rather than relying on AI-generated calculations. The AI tutor provides explanations, hints, and guidance based on verified results.

## Project Objective

Detrixa AI bridges traditional linear algebra education with artificial intelligence, making mathematical concepts more accessible, interactive, and easier to understand.
