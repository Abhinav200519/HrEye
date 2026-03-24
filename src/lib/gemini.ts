import { Employee, EmployeePrediction } from "@/types/employee";

const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const BATCH_SIZE = 20;

export async function predictWithGemini(
  employees: Employee[]
): Promise<EmployeePrediction[]> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey || apiKey === "Enter gemini api key") {
    throw new Error("Please set VITE_GEMINI_API_KEY in your .env file.");
  }
  const allPredictions: EmployeePrediction[] = [];

  for (let i = 0; i < employees.length; i += BATCH_SIZE) {
    const batch = employees.slice(i, i + BATCH_SIZE);
    const batchPredictions = await predictBatch(batch, apiKey);
    allPredictions.push(...batchPredictions);
  }

  allPredictions.sort((a, b) => b.riskScore - a.riskScore);
  return allPredictions;
}

async function predictBatch(
  employees: Employee[],
  apiKey: string
): Promise<EmployeePrediction[]> {
  const prompt = `Analyze these employees for attrition risk (0-100 score). Return ONLY a JSON array: [{"employeeId":<id>,"riskScore":<0-100>,"category":"<low|medium|high>","categoryLabel":"<Likely to Stay|Uncertain|High Risk>"}]. Employee data: ${JSON.stringify(employees)}`;

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  
  // Clean the response - remove markdown code blocks if present
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  
  let predictions: Array<{
    employeeId: number;
    riskScore: number;
    category: 'low' | 'medium' | 'high';
    categoryLabel: string;
  }>;

  try {
    predictions = JSON.parse(cleaned);
  } catch {
    throw new Error("Failed to parse Gemini response. Please try again.");
  }

  return employees.map((emp) => {
    const pred = predictions.find((p) => p.employeeId === emp.employeeId);
    const riskScore = pred?.riskScore ?? 50;
    const category = pred?.category ?? (riskScore <= 30 ? "low" : riskScore <= 70 ? "medium" : "high");
    const categoryLabel = pred?.categoryLabel ?? (category === "low" ? "Likely to Stay" : category === "medium" ? "Uncertain" : "High Risk");

    return {
      ...emp,
      riskScore,
      category,
      categoryLabel,
    };
  });
}
