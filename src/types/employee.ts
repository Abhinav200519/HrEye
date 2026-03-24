export interface Employee {
  employeeId: number;
  age: number;
  gender: string;
  maritalStatus: string;
  department: string;
  jobLevel: number;
  monthlyIncome: number;
  overTime: string;
  distanceFromHome: number;
  environmentSatisfaction: number;
  jobSatisfaction: number;
  workLifeBalance: number;
  numCompaniesWorked: number;
  percentSalaryHike: number;
  performanceRating: number;
  trainingTimesLastYear: number;
  yearsAtCompany: number;
  yearsInCurrentRole: number;
  yearsSinceLastPromotion: number;
  yearsWithCurrManager: number;
}

export interface EmployeePrediction extends Employee {
  riskScore: number;
  category: 'low' | 'medium' | 'high';
  categoryLabel: string;
  explanation?: string;
  recommendations?: string[];
}

export interface DepartmentRisk {
  department: string;
  averageScore: number;
}

export interface RiskSummary {
  lowRisk: number;
  mediumRisk: number;
  highRisk: number;
  averageScore: number;
}
