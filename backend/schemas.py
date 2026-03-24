"""Pydantic models for request/response schemas."""

from typing import Literal, Optional
from pydantic import BaseModel, Field


class EmployeeInput(BaseModel):
    """Employee data input schema matching CSV format."""

    employee_id: int = Field(..., alias="EmployeeID")
    name: Optional[str] = Field(None, alias="Name")
    age: int = Field(..., alias="Age")
    gender: str = Field(..., alias="Gender")
    marital_status: str = Field(..., alias="MaritalStatus")
    department: str = Field(..., alias="Department")
    job_level: int = Field(..., alias="JobLevel")
    monthly_income: float = Field(..., alias="MonthlyIncome")
    over_time: str = Field(..., alias="OverTime")
    distance_from_home: int = Field(..., alias="DistanceFromHome")
    environment_satisfaction: int = Field(..., alias="EnvironmentSatisfaction")
    job_satisfaction: int = Field(..., alias="JobSatisfaction")
    work_life_balance: int = Field(..., alias="WorkLifeBalance")
    num_companies_worked: int = Field(..., alias="NumCompaniesWorked")
    percent_salary_hike: int = Field(..., alias="PercentSalaryHike")
    performance_rating: int = Field(..., alias="PerformanceRating")
    training_times_last_year: int = Field(..., alias="TrainingTimesLastYear")
    years_at_company: int = Field(..., alias="YearsAtCompany")
    years_in_current_role: int = Field(..., alias="YearsInCurrentRole")
    years_since_last_promotion: int = Field(..., alias="YearsSinceLastPromotion")
    years_with_curr_manager: int = Field(..., alias="YearsWithCurrManager")

    class Config:
        populate_by_name = True


class RiskFactors(BaseModel):
    """Risk factors extracted from employee data."""

    age: int
    tenure: int
    job_satisfaction: int
    work_life_balance: int
    overtime: str
    income: float
    environment_satisfaction: int
    distance_from_home: int
    years_since_last_promotion: int
    num_companies_worked: int


class PredictionResult(BaseModel):
    """Prediction result for a single employee."""

    employee_id: int
    name: Optional[str] = None
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: Literal["Low", "Medium", "High"]
    category: Literal["low", "medium", "high"]
    category_label: str
    factors: RiskFactors
    department: str
    gender: str
    marital_status: str
    job_level: int
    performance_rating: int


class ExplanationRequest(BaseModel):
    """Request body for generating explanation."""

    employee_id: int
    name: Optional[str] = None
    risk_score: int
    risk_level: Literal["Low", "Medium", "High"]
    factors: RiskFactors


class ExplanationResponse(BaseModel):
    """Response containing Gemini-generated explanation."""

    employee_id: int
    explanation: str
    recommendations: list[str]


class PredictResponse(BaseModel):
    """Response from the /predict endpoint."""

    success: bool
    total_employees: int
    predictions: list[PredictionResult]
    summary: dict


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    model_loaded: bool
    gemini_configured: bool


class ErrorResponse(BaseModel):
    """Error response schema."""

    success: bool = False
    error: str
    detail: Optional[str] = None
