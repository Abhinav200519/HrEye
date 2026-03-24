"""HrEye Backend API - Employee Attrition Prediction Service."""

import io
import logging
from contextlib import asynccontextmanager
from typing import Optional

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import config
from gemini_service import gemini_service
from ml_service import ml_service
from schemas import (
    EmployeeInput,
    ErrorResponse,
    ExplanationRequest,
    ExplanationResponse,
    HealthResponse,
    PredictResponse,
    PredictionResult,
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    logger.info("Starting HrEye Backend...")

    try:
        ml_service.load_model()
        logger.info("ML model loaded successfully")
    except Exception as e:
        logger.error(f"Failed to load ML model: {e}")
        raise

    gemini_service.configure()

    yield

    # Shutdown
    logger.info("Shutting down HrEye Backend...")


# Create FastAPI app
app = FastAPI(
    title="HrEye - Employee Attrition Prediction API",
    description="Backend API for predicting employee attrition risk using ML and generating AI-powered explanations.",
    version="1.0.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
async def root():
    """Root endpoint."""
    return {"message": "HrEye API is running", "version": "1.0.0"}


@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check():
    """Check API health status."""
    return HealthResponse(
        status="healthy",
        model_loaded=ml_service.is_loaded,
        gemini_configured=gemini_service.is_configured,
    )


def parse_csv_file(contents: bytes) -> list[EmployeeInput]:
    """Parse uploaded CSV file into EmployeeInput objects."""
    try:
        # Read CSV with pandas
        df = pd.read_csv(io.BytesIO(contents))

        # Strip whitespace from column names
        df.columns = df.columns.str.strip()

        # Expected columns mapping
        column_mapping = {
            "EmployeeID": "EmployeeID",
            "Name": "Name",
            "Age": "Age",
            "Gender": "Gender",
            "MaritalStatus": "MaritalStatus",
            "Department": "Department",
            "JobLevel": "JobLevel",
            "MonthlyIncome": "MonthlyIncome",
            "OverTime": "OverTime",
            "DistanceFromHome": "DistanceFromHome",
            "EnvironmentSatisfaction": "EnvironmentSatisfaction",
            "JobSatisfaction": "JobSatisfaction",
            "WorkLifeBalance": "WorkLifeBalance",
            "NumCompaniesWorked": "NumCompaniesWorked",
            "PercentSalaryHike": "PercentSalaryHike",
            "PerformanceRating": "PerformanceRating",
            "TrainingTimesLastYear": "TrainingTimesLastYear",
            "YearsAtCompany": "YearsAtCompany",
            "YearsInCurrentRole": "YearsInCurrentRole",
            "YearsSinceLastPromotion": "YearsSinceLastPromotion",
            "YearsWithCurrManager": "YearsWithCurrManager",
        }

        # Validate required columns
        required_cols = [
            "EmployeeID",
            "Age",
            "Gender",
            "MaritalStatus",
            "Department",
            "JobLevel",
            "MonthlyIncome",
            "OverTime",
            "DistanceFromHome",
            "EnvironmentSatisfaction",
            "JobSatisfaction",
            "WorkLifeBalance",
            "NumCompaniesWorked",
            "PercentSalaryHike",
            "PerformanceRating",
            "TrainingTimesLastYear",
            "YearsAtCompany",
            "YearsInCurrentRole",
            "YearsSinceLastPromotion",
            "YearsWithCurrManager",
        ]

        missing_cols = [col for col in required_cols if col not in df.columns]
        if missing_cols:
            raise ValueError(f"Missing required columns: {', '.join(missing_cols)}")

        # Convert to EmployeeInput objects
        employees = []
        for idx, row in df.iterrows():
            try:
                emp = EmployeeInput(
                    EmployeeID=int(row["EmployeeID"]),
                    Name=str(row.get("Name", "")) if pd.notna(row.get("Name")) else None,
                    Age=int(row["Age"]),
                    Gender=str(row["Gender"]),
                    MaritalStatus=str(row["MaritalStatus"]),
                    Department=str(row["Department"]),
                    JobLevel=int(row["JobLevel"]),
                    MonthlyIncome=float(row["MonthlyIncome"]),
                    OverTime=str(row["OverTime"]),
                    DistanceFromHome=int(row["DistanceFromHome"]),
                    EnvironmentSatisfaction=int(row["EnvironmentSatisfaction"]),
                    JobSatisfaction=int(row["JobSatisfaction"]),
                    WorkLifeBalance=int(row["WorkLifeBalance"]),
                    NumCompaniesWorked=int(row["NumCompaniesWorked"]),
                    PercentSalaryHike=int(row["PercentSalaryHike"]),
                    PerformanceRating=int(row["PerformanceRating"]),
                    TrainingTimesLastYear=int(row["TrainingTimesLastYear"]),
                    YearsAtCompany=int(row["YearsAtCompany"]),
                    YearsInCurrentRole=int(row["YearsInCurrentRole"]),
                    YearsSinceLastPromotion=int(row["YearsSinceLastPromotion"]),
                    YearsWithCurrManager=int(row["YearsWithCurrManager"]),
                )
                employees.append(emp)
            except Exception as e:
                logger.warning(f"Error parsing row {idx}: {e}")
                continue

        if not employees:
            raise ValueError("No valid employee records found in CSV")

        return employees

    except pd.errors.EmptyDataError:
        raise ValueError("CSV file is empty")
    except Exception as e:
        raise ValueError(f"Failed to parse CSV: {str(e)}")


@app.post("/predict", response_model=PredictResponse, tags=["Predictions"])
async def predict_attrition(file: UploadFile = File(...)):
    """
    Predict attrition risk for employees from CSV upload.

    Expected CSV format:
    EmployeeID, Name, Age, Gender, MaritalStatus, Department, JobLevel,
    MonthlyIncome, OverTime, DistanceFromHome, EnvironmentSatisfaction,
    JobSatisfaction, WorkLifeBalance, NumCompaniesWorked, PercentSalaryHike,
    PerformanceRating, TrainingTimesLastYear, YearsAtCompany, YearsInCurrentRole,
    YearsSinceLastPromotion, YearsWithCurrManager
    """
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    if not file.filename.endswith((".csv", ".CSV")):
        raise HTTPException(
            status_code=400, detail="Invalid file type. Please upload a CSV file."
        )

    try:
        # Read file contents
        contents = await file.read()

        # Parse CSV
        employees = parse_csv_file(contents)
        logger.info(f"Parsed {len(employees)} employees from CSV")

        # Run predictions
        predictions = ml_service.predict(employees)
        logger.info(f"Generated predictions for {len(predictions)} employees")

        # Calculate summary stats
        low_risk = sum(1 for p in predictions if p.category == "low")
        medium_risk = sum(1 for p in predictions if p.category == "medium")
        high_risk = sum(1 for p in predictions if p.category == "high")
        avg_score = sum(p.risk_score for p in predictions) / len(predictions)

        summary = {
            "low_risk": low_risk,
            "medium_risk": medium_risk,
            "high_risk": high_risk,
            "average_score": round(avg_score, 1),
        }

        return PredictResponse(
            success=True,
            total_employees=len(predictions),
            predictions=predictions,
            summary=summary,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@app.post("/predict/json", response_model=PredictResponse, tags=["Predictions"])
async def predict_attrition_json(employees: list[EmployeeInput]):
    """
    Predict attrition risk for employees from JSON payload.

    Alternative to CSV upload for direct API integration.
    """
    if not employees:
        raise HTTPException(status_code=400, detail="No employees provided")

    try:
        predictions = ml_service.predict(employees)

        low_risk = sum(1 for p in predictions if p.category == "low")
        medium_risk = sum(1 for p in predictions if p.category == "medium")
        high_risk = sum(1 for p in predictions if p.category == "high")
        avg_score = sum(p.risk_score for p in predictions) / len(predictions)

        summary = {
            "low_risk": low_risk,
            "medium_risk": medium_risk,
            "high_risk": high_risk,
            "average_score": round(avg_score, 1),
        }

        return PredictResponse(
            success=True,
            total_employees=len(predictions),
            predictions=predictions,
            summary=summary,
        )

    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")


@app.post("/explain", response_model=ExplanationResponse, tags=["Explanations"])
async def generate_explanation(request: ExplanationRequest):
    """
    Generate AI-powered explanation for an employee's risk score.

    Uses Gemini API to create human-readable insights.
    Falls back to rule-based explanations if Gemini is unavailable.
    """
    try:
        explanation = await gemini_service.generate_explanation(request)
        return explanation
    except Exception as e:
        logger.error(f"Explanation error: {e}")
        raise HTTPException(
            status_code=500, detail=f"Failed to generate explanation: {str(e)}"
        )


@app.post("/explain/batch", response_model=list[ExplanationResponse], tags=["Explanations"])
async def generate_explanations_batch(requests: list[ExplanationRequest]):
    """
    Generate explanations for multiple employees in batch.

    Limited to 10 employees per request to manage API costs.
    """
    if len(requests) > 10:
        raise HTTPException(
            status_code=400,
            detail="Batch limit exceeded. Maximum 10 employees per request.",
        )

    explanations = []
    for request in requests:
        try:
            explanation = await gemini_service.generate_explanation(request)
            explanations.append(explanation)
        except Exception as e:
            logger.error(f"Explanation error for employee {request.employee_id}: {e}")
            # Add fallback explanation
            explanations.append(
                ExplanationResponse(
                    employee_id=request.employee_id,
                    explanation="Unable to generate explanation at this time.",
                    recommendations=["Please try again later."],
                )
            )

    return explanations


@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc: HTTPException):
    """Handle HTTP exceptions."""
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            success=False, error=exc.detail, detail=str(exc.detail)
        ).model_dump(),
    )


@app.exception_handler(Exception)
async def general_exception_handler(request, exc: Exception):
    """Handle general exceptions."""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(
            success=False, error="Internal server error", detail=str(exc)
        ).model_dump(),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=config.HOST,
        port=config.PORT,
        reload=True,
        log_level="info",
    )
