"""ML Model service for attrition prediction."""

import logging
from pathlib import Path
from typing import Any, Optional

import joblib
import pandas as pd
import numpy as np

from config import config
from schemas import EmployeeInput, PredictionResult, RiskFactors

logger = logging.getLogger(__name__)


class MLModelService:
    """Service for loading and using the attrition prediction model."""

    def __init__(self):
        self._model: Optional[Any] = None
        self._model_path = Path(config.MODEL_PATH)

    @property
    def is_loaded(self) -> bool:
        """Check if model is loaded."""
        return self._model is not None

    def load_model(self) -> None:
        """Load the ML model from disk."""
        if not self._model_path.exists():
            raise FileNotFoundError(f"Model file not found: {self._model_path}")

        logger.info(f"Loading model from: {self._model_path}")
        self._model = joblib.load(self._model_path)
        logger.info("Model loaded successfully")

    def _prepare_features(self, employees: list[EmployeeInput]) -> pd.DataFrame:
        """Convert employee data to model input format."""
        # Create DataFrame from employee data
        data = []
        for emp in employees:
            row = {
                "Age": emp.age,
                "Gender": emp.gender,
                "MaritalStatus": emp.marital_status,
                "Department": emp.department,
                "JobLevel": emp.job_level,
                "MonthlyIncome": emp.monthly_income,
                "OverTime": emp.over_time,
                "DistanceFromHome": emp.distance_from_home,
                "EnvironmentSatisfaction": emp.environment_satisfaction,
                "JobSatisfaction": emp.job_satisfaction,
                "WorkLifeBalance": emp.work_life_balance,
                "NumCompaniesWorked": emp.num_companies_worked,
                "PercentSalaryHike": emp.percent_salary_hike,
                "PerformanceRating": emp.performance_rating,
                "TrainingTimesLastYear": emp.training_times_last_year,
                "YearsAtCompany": emp.years_at_company,
                "YearsInCurrentRole": emp.years_in_current_role,
                "YearsSinceLastPromotion": emp.years_since_last_promotion,
                "YearsWithCurrManager": emp.years_with_curr_manager,
            }
            data.append(row)

        return pd.DataFrame(data)

    def _calculate_risk_level(self, probability: float) -> tuple[str, str, str]:
        """Calculate risk level from probability."""
        if probability < 0.3:
            return "Low", "low", "Likely to Stay"
        elif probability < 0.6:
            return "Medium", "medium", "Uncertain"
        else:
            return "High", "high", "High Risk"

    def predict(self, employees: list[EmployeeInput]) -> list[PredictionResult]:
        """Generate predictions for a list of employees."""
        if not self.is_loaded:
            raise RuntimeError("Model not loaded. Call load_model() first.")

        # Prepare features
        features_df = self._prepare_features(employees)
        logger.info(f"Prepared features for {len(employees)} employees")

        # Get predictions
        try:
            # predict_proba returns [[prob_class_0, prob_class_1], ...]
            probabilities = self._model.predict_proba(features_df)

            # Handle different model output formats
            if len(probabilities.shape) == 2 and probabilities.shape[1] == 2:
                # Binary classification: take probability of class 1 (attrition)
                attrition_probs = probabilities[:, 1]
            else:
                attrition_probs = probabilities.flatten()

        except Exception as e:
            logger.error(f"Prediction error: {e}")
            # Fallback: use predict() and create synthetic probabilities
            predictions = self._model.predict(features_df)
            attrition_probs = np.array([0.8 if p == 1 else 0.2 for p in predictions])

        # Build results
        results = []
        for idx, emp in enumerate(employees):
            prob = float(attrition_probs[idx])
            risk_score = int(round(prob * 100))
            risk_level, category, category_label = self._calculate_risk_level(prob)

            factors = RiskFactors(
                age=emp.age,
                tenure=emp.years_at_company,
                job_satisfaction=emp.job_satisfaction,
                work_life_balance=emp.work_life_balance,
                overtime=emp.over_time,
                income=emp.monthly_income,
                environment_satisfaction=emp.environment_satisfaction,
                distance_from_home=emp.distance_from_home,
                years_since_last_promotion=emp.years_since_last_promotion,
                num_companies_worked=emp.num_companies_worked,
            )

            result = PredictionResult(
                employee_id=emp.employee_id,
                name=emp.name,
                risk_score=risk_score,
                risk_level=risk_level,
                category=category,
                category_label=category_label,
                factors=factors,
                department=emp.department,
                gender=emp.gender,
                marital_status=emp.marital_status,
                job_level=emp.job_level,
                performance_rating=emp.performance_rating,
            )
            results.append(result)

        # Sort by risk score descending
        results.sort(key=lambda x: x.risk_score, reverse=True)

        return results


# Global instance
ml_service = MLModelService()
