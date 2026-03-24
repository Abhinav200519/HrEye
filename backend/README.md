# HrEye Backend - Employee Attrition Prediction API

A FastAPI backend service for predicting employee attrition risk using machine learning and generating AI-powered explanations via Google Gemini.

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   React Frontend │────▶│   FastAPI Backend │────▶│  Gemini API     │
│   (Port 8080)    │     │   (Port 8000)     │     │  (Explanations) │
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────────┐
                        │   ML Pipeline    │
                        │   (scikit-learn) │
                        └──────────────────┘
```

## Features

- **ML-Powered Predictions**: Uses a trained scikit-learn pipeline for accurate attrition risk scoring
- **AI Explanations**: Generates human-readable insights using Google Gemini API
- **CSV Upload**: Accepts employee data via CSV file upload
- **JSON API**: Alternative JSON endpoint for direct API integration
- **Batch Processing**: Support for batch explanation generation
- **CORS Enabled**: Ready for frontend integration

## Prerequisites

- Python 3.10+
- pip or conda
- The ML model file: `attrition_pipeline.pkl`

## Installation

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv

   # Windows
   venv\Scripts\activate

   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment:**
   ```bash
   # Copy example env file
   cp .env.example .env

   # Edit .env with your settings
   # - GEMINI_API_KEY: Your Google Gemini API key
   # - MODEL_PATH: Path to attrition_pipeline.pkl
   ```

## Running the Server

```bash
# Development mode with auto-reload
python main.py

# Or using uvicorn directly
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at: `http://localhost:8000`

## API Endpoints

### Health Check
```http
GET /health
```

Response:
```json
{
  "status": "healthy",
  "model_loaded": true,
  "gemini_configured": true
}
```

### Predict (CSV Upload)
```http
POST /predict
Content-Type: multipart/form-data
```

Upload a CSV file with the following columns:
- EmployeeID, Name, Age, Gender, MaritalStatus, Department
- JobLevel, MonthlyIncome, OverTime, DistanceFromHome
- EnvironmentSatisfaction, JobSatisfaction, WorkLifeBalance
- NumCompaniesWorked, PercentSalaryHike, PerformanceRating
- TrainingTimesLastYear, YearsAtCompany, YearsInCurrentRole
- YearsSinceLastPromotion, YearsWithCurrManager

Response:
```json
{
  "success": true,
  "total_employees": 10,
  "predictions": [
    {
      "employee_id": 1,
      "name": "John Doe",
      "risk_score": 72,
      "risk_level": "High",
      "category": "high",
      "category_label": "High Risk",
      "factors": {
        "age": 24,
        "tenure": 1,
        "job_satisfaction": 2,
        "work_life_balance": 3,
        "overtime": "Yes",
        "income": 42000,
        "environment_satisfaction": 2,
        "distance_from_home": 15,
        "years_since_last_promotion": 0,
        "num_companies_worked": 3
      },
      "department": "Sales",
      "gender": "Male",
      "marital_status": "Single",
      "job_level": 1,
      "performance_rating": 3
    }
  ],
  "summary": {
    "low_risk": 3,
    "medium_risk": 4,
    "high_risk": 3,
    "average_score": 52.5
  }
}
```

### Predict (JSON)
```http
POST /predict/json
Content-Type: application/json
```

Request body:
```json
[
  {
    "EmployeeID": 1,
    "Age": 24,
    "Gender": "Male",
    "MaritalStatus": "Single",
    "Department": "Sales",
    "JobLevel": 1,
    "MonthlyIncome": 42000,
    "OverTime": "Yes",
    "DistanceFromHome": 15,
    "EnvironmentSatisfaction": 2,
    "JobSatisfaction": 2,
    "WorkLifeBalance": 3,
    "NumCompaniesWorked": 3,
    "PercentSalaryHike": 11,
    "PerformanceRating": 3,
    "TrainingTimesLastYear": 2,
    "YearsAtCompany": 1,
    "YearsInCurrentRole": 1,
    "YearsSinceLastPromotion": 0,
    "YearsWithCurrManager": 1
  }
]
```

### Generate Explanation
```http
POST /explain
Content-Type: application/json
```

Request body:
```json
{
  "employee_id": 1,
  "risk_score": 72,
  "risk_level": "High",
  "factors": {
    "age": 24,
    "tenure": 1,
    "job_satisfaction": 2,
    "work_life_balance": 3,
    "overtime": "Yes",
    "income": 42000,
    "environment_satisfaction": 2,
    "distance_from_home": 15,
    "years_since_last_promotion": 0,
    "num_companies_worked": 3
  }
}
```

Response:
```json
{
  "employee_id": 1,
  "explanation": "This employee shows high attrition risk primarily due to low job satisfaction (2/4), short tenure (1 year), and regular overtime work. The combination of these factors indicates potential burnout and disengagement.",
  "recommendations": [
    "Schedule a one-on-one to discuss job satisfaction and career goals",
    "Review workload and overtime requirements",
    "Implement an enhanced onboarding follow-up program"
  ]
}
```

### Batch Explanations
```http
POST /explain/batch
Content-Type: application/json
```

Request body: Array of explanation requests (max 10)

## Sample CSV Format

```csv
EmployeeID,Name,Age,Gender,MaritalStatus,Department,JobLevel,MonthlyIncome,OverTime,DistanceFromHome,EnvironmentSatisfaction,JobSatisfaction,WorkLifeBalance,NumCompaniesWorked,PercentSalaryHike,PerformanceRating,TrainingTimesLastYear,YearsAtCompany,YearsInCurrentRole,YearsSinceLastPromotion,YearsWithCurrManager
1,John Doe,24,Male,Single,Sales,1,42000,Yes,15,2,2,3,3,11,3,2,1,1,0,1
2,Jane Smith,35,Female,Married,Research & Development,3,85000,No,5,4,4,4,2,15,4,3,8,5,2,6
```

## Frontend Integration

### Using the API from React

```typescript
import { predictFromJSON, getExplanation, toPredictions } from "@/lib/api";

// Get predictions
const response = await predictFromJSON(employees);
const predictions = toPredictions(response, employees);

// Get AI explanation for an employee
const explanation = await getExplanation({
  employee_id: employee.employeeId,
  risk_score: employee.riskScore,
  risk_level: "High",
  factors: {
    age: employee.age,
    tenure: employee.yearsAtCompany,
    job_satisfaction: employee.jobSatisfaction,
    work_life_balance: employee.workLifeBalance,
    overtime: employee.overTime,
    income: employee.monthlyIncome,
    environment_satisfaction: employee.environmentSatisfaction,
    distance_from_home: employee.distanceFromHome,
    years_since_last_promotion: employee.yearsSinceLastPromotion,
    num_companies_worked: employee.numCompaniesWorked,
  },
});
```

## Risk Score Calculation

The ML model outputs a probability of attrition, which is converted to a risk score:

```python
risk_score = probability * 100

if probability < 0.3:
    risk_level = "Low"      # Likely to Stay
elif probability < 0.6:
    risk_level = "Medium"   # Uncertain
else:
    risk_level = "High"     # High Risk
```

## Project Structure

```
backend/
├── main.py              # FastAPI application
├── config.py            # Configuration management
├── schemas.py           # Pydantic models
├── ml_service.py        # ML model loading and prediction
├── gemini_service.py    # Gemini API integration
├── requirements.txt     # Python dependencies
├── .env                 # Environment variables
└── .env.example         # Environment template
```

## Error Handling

All errors return a consistent JSON format:

```json
{
  "success": false,
  "error": "Error message",
  "detail": "Detailed error information"
}
```

## Production Deployment

1. Set environment variables securely
2. Use a production WSGI server (gunicorn) with uvicorn workers
3. Enable HTTPS
4. Configure proper CORS origins

```bash
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

## License

MIT License
