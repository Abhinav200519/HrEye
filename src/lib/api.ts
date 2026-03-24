/**
 * API Service for HrEye Backend Communication
 */

import { Employee, EmployeePrediction } from "@/types/employee";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export interface RiskFactors {
  age: number;
  tenure: number;
  job_satisfaction: number;
  work_life_balance: number;
  overtime: string;
  income: number;
  environment_satisfaction: number;
  distance_from_home: number;
  years_since_last_promotion: number;
  num_companies_worked: number;
}

export interface PredictionResult {
  employee_id: number;
  name: string | null;
  risk_score: number;
  risk_level: "Low" | "Medium" | "High";
  category: "low" | "medium" | "high";
  category_label: string;
  factors: RiskFactors;
  department: string;
  gender: string;
  marital_status: string;
  job_level: number;
  performance_rating: number;
}

export interface PredictResponse {
  success: boolean;
  total_employees: number;
  predictions: PredictionResult[];
  summary: {
    low_risk: number;
    medium_risk: number;
    high_risk: number;
    average_score: number;
  };
}

export interface ExplanationRequest {
  employee_id: number;
  name?: string;
  risk_score: number;
  risk_level: "Low" | "Medium" | "High";
  factors: RiskFactors;
}

export interface ExplanationResponse {
  employee_id: number;
  explanation: string;
  recommendations: string[];
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  gemini_configured: boolean;
}

/**
 * Check if the backend is healthy and ready
 */
export async function checkHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error("Backend health check failed");
  }
  return response.json();
}

/**
 * Upload CSV file and get predictions from ML model
 */
export async function predictFromCSV(file: File): Promise<PredictResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/predict`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Prediction request failed");
  }

  return response.json();
}

/**
 * Send employee data as JSON and get predictions
 */
export async function predictFromJSON(
  employees: Employee[]
): Promise<PredictResponse> {
  // Transform frontend Employee format to backend EmployeeInput format
  const employeeInputs = employees.map((emp) => ({
    EmployeeID: emp.employeeId,
    Name: null,
    Age: emp.age,
    Gender: emp.gender,
    MaritalStatus: emp.maritalStatus,
    Department: emp.department,
    JobLevel: emp.jobLevel,
    MonthlyIncome: emp.monthlyIncome,
    OverTime: emp.overTime,
    DistanceFromHome: emp.distanceFromHome,
    EnvironmentSatisfaction: emp.environmentSatisfaction,
    JobSatisfaction: emp.jobSatisfaction,
    WorkLifeBalance: emp.workLifeBalance,
    NumCompaniesWorked: emp.numCompaniesWorked,
    PercentSalaryHike: emp.percentSalaryHike,
    PerformanceRating: emp.performanceRating,
    TrainingTimesLastYear: emp.trainingTimesLastYear,
    YearsAtCompany: emp.yearsAtCompany,
    YearsInCurrentRole: emp.yearsInCurrentRole,
    YearsSinceLastPromotion: emp.yearsSinceLastPromotion,
    YearsWithCurrManager: emp.yearsWithCurrManager,
  }));

  const response = await fetch(`${API_BASE_URL}/predict/json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(employeeInputs),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Prediction request failed");
  }

  return response.json();
}

/**
 * Get AI-generated explanation for an employee's risk
 */
export async function getExplanation(
  request: ExplanationRequest
): Promise<ExplanationResponse> {
  const response = await fetch(`${API_BASE_URL}/explain`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Explanation request failed");
  }

  return response.json();
}

/**
 * Get explanations for multiple employees in batch
 */
export async function getExplanationsBatch(
  requests: ExplanationRequest[]
): Promise<ExplanationResponse[]> {
  const response = await fetch(`${API_BASE_URL}/explain/batch`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requests),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Batch explanation request failed");
  }

  return response.json();
}

/**
 * Convert backend PredictionResult to frontend EmployeePrediction
 */
export function toPrediction(result: PredictionResult, originalEmployee?: Employee): EmployeePrediction {
  return {
    employeeId: result.employee_id,
    age: result.factors.age,
    gender: result.gender,
    maritalStatus: result.marital_status,
    department: result.department,
    jobLevel: result.job_level,
    monthlyIncome: result.factors.income,
    overTime: result.factors.overtime,
    distanceFromHome: result.factors.distance_from_home,
    environmentSatisfaction: result.factors.environment_satisfaction,
    jobSatisfaction: result.factors.job_satisfaction,
    workLifeBalance: result.factors.work_life_balance,
    numCompaniesWorked: result.factors.num_companies_worked,
    percentSalaryHike: originalEmployee?.percentSalaryHike ?? 0,
    performanceRating: result.performance_rating,
    trainingTimesLastYear: originalEmployee?.trainingTimesLastYear ?? 0,
    yearsAtCompany: result.factors.tenure,
    yearsInCurrentRole: originalEmployee?.yearsInCurrentRole ?? 0,
    yearsSinceLastPromotion: result.factors.years_since_last_promotion,
    yearsWithCurrManager: originalEmployee?.yearsWithCurrManager ?? 0,
    riskScore: result.risk_score,
    category: result.category,
    categoryLabel: result.category_label,
  };
}

/**
 * Convert PredictResponse to EmployeePrediction array
 */
export function toPredictions(
  response: PredictResponse,
  originalEmployees?: Employee[]
): EmployeePrediction[] {
  return response.predictions.map((result) => {
    const originalEmployee = originalEmployees?.find(
      (e) => e.employeeId === result.employee_id
    );
    return toPrediction(result, originalEmployee);
  });
}
