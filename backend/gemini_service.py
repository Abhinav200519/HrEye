"""Gemini API service for generating human-readable explanations."""

import logging
from typing import Optional

import google.generativeai as genai

from config import config
from schemas import ExplanationRequest, ExplanationResponse, RiskFactors

logger = logging.getLogger(__name__)


class GeminiService:
    """Service for generating AI-powered explanations using Gemini."""

    def __init__(self):
        self._model: Optional[genai.GenerativeModel] = None
        self._configured = False

    @property
    def is_configured(self) -> bool:
        """Check if Gemini is configured."""
        return self._configured

    def configure(self) -> None:
        """Configure Gemini API client."""
        if not config.GEMINI_API_KEY:
            logger.warning("Gemini API key not configured")
            return

        try:
            genai.configure(api_key=config.GEMINI_API_KEY)
            self._model = genai.GenerativeModel("gemini-2.0-flash")
            self._configured = True
            logger.info("Gemini API configured successfully")
        except Exception as e:
            logger.error(f"Failed to configure Gemini: {e}")
            self._configured = False

    def _build_prompt(self, request: ExplanationRequest) -> str:
        """Build the prompt for Gemini."""
        factors = request.factors

        return f"""You are an HR analytics expert. Analyze this employee's attrition risk and provide a concise, actionable explanation.

Employee Details:
- Risk Score: {request.risk_score}/100 ({request.risk_level} Risk)
- Age: {factors.age} years
- Tenure: {factors.tenure} years at company
- Job Satisfaction: {factors.job_satisfaction}/4
- Work-Life Balance: {factors.work_life_balance}/4
- Environment Satisfaction: {factors.environment_satisfaction}/4
- Overtime: {factors.overtime}
- Monthly Income: ${factors.income:,.0f}
- Distance from Home: {factors.distance_from_home} km
- Years Since Last Promotion: {factors.years_since_last_promotion}
- Number of Companies Worked: {factors.num_companies_worked}

Provide a response in this exact JSON format (no markdown, just raw JSON):
{{
  "explanation": "2-3 sentence analysis of why this employee has {request.risk_level.lower()} attrition risk, citing specific factors",
  "recommendations": ["First specific action", "Second specific action", "Third specific action"]
}}

Guidelines:
- Be concise and HR-focused
- Reference specific numbers from the data
- Provide actionable recommendations
- Keep explanation under 100 words
- Provide exactly 3 recommendations"""

    async def generate_explanation(
        self, request: ExplanationRequest
    ) -> ExplanationResponse:
        """Generate explanation for an employee's risk score."""
        if not self._configured or not self._model:
            # Return fallback explanation
            return self._generate_fallback(request)

        try:
            prompt = self._build_prompt(request)

            response = self._model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.3,
                    max_output_tokens=500,
                ),
            )

            # Parse response
            text = response.text.strip()

            # Clean markdown if present
            if text.startswith("```"):
                text = text.split("```")[1]
                if text.startswith("json"):
                    text = text[4:]
                text = text.strip()

            import json

            result = json.loads(text)

            return ExplanationResponse(
                employee_id=request.employee_id,
                explanation=result.get("explanation", "Unable to generate explanation."),
                recommendations=result.get("recommendations", []),
            )

        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            return self._generate_fallback(request)

    def _generate_fallback(self, request: ExplanationRequest) -> ExplanationResponse:
        """Generate rule-based explanation when Gemini is unavailable."""
        factors = request.factors
        risk_level = request.risk_level.lower()

        # Build explanation based on key factors
        concerns = []
        positives = []

        # Tenure analysis
        if factors.tenure < 2:
            concerns.append(f"short tenure ({factors.tenure} year(s))")
        elif factors.tenure > 10:
            positives.append(f"long tenure ({factors.tenure} years)")

        # Job satisfaction
        if factors.job_satisfaction <= 2:
            concerns.append(f"low job satisfaction ({factors.job_satisfaction}/4)")
        elif factors.job_satisfaction >= 4:
            positives.append("high job satisfaction")

        # Work-life balance
        if factors.work_life_balance <= 2:
            concerns.append(f"poor work-life balance ({factors.work_life_balance}/4)")

        # Overtime
        if factors.overtime.lower() == "yes":
            concerns.append("regular overtime")

        # Age
        if factors.age < 30:
            concerns.append(f"younger age ({factors.age})")

        # Promotion gap
        if factors.years_since_last_promotion > 5:
            concerns.append(
                f"long time since promotion ({factors.years_since_last_promotion} years)"
            )

        # Build explanation
        if risk_level == "high":
            if concerns:
                explanation = f"This employee shows high attrition risk primarily due to {', '.join(concerns[:3])}. Immediate attention is recommended."
            else:
                explanation = "This employee shows high attrition risk based on multiple combined factors."
        elif risk_level == "medium":
            explanation = f"This employee has moderate attrition risk. Key concerns include {', '.join(concerns[:2]) if concerns else 'borderline satisfaction scores'}."
        else:
            if positives:
                explanation = f"This employee has low attrition risk, supported by {', '.join(positives[:2])}."
            else:
                explanation = "This employee shows stable retention indicators with low attrition risk."

        # Generate recommendations
        recommendations = []
        if factors.job_satisfaction <= 2:
            recommendations.append(
                "Schedule a one-on-one to discuss job satisfaction and career goals"
            )
        if factors.tenure < 2:
            recommendations.append(
                "Implement an enhanced onboarding follow-up program"
            )
        if factors.work_life_balance <= 2:
            recommendations.append(
                "Review workload distribution and consider flexible arrangements"
            )
        if factors.overtime.lower() == "yes":
            recommendations.append("Evaluate overtime patterns and workload balance")
        if factors.years_since_last_promotion > 3:
            recommendations.append(
                "Discuss career progression and development opportunities"
            )

        # Ensure at least 3 recommendations
        default_recs = [
            "Conduct regular check-ins to monitor engagement",
            "Recognize and reward contributions appropriately",
            "Provide growth and learning opportunities",
        ]
        while len(recommendations) < 3:
            for rec in default_recs:
                if rec not in recommendations:
                    recommendations.append(rec)
                    break

        return ExplanationResponse(
            employee_id=request.employee_id,
            explanation=explanation,
            recommendations=recommendations[:3],
        )


# Global instance
gemini_service = GeminiService()
