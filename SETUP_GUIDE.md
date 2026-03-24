# HrEye - Employee Attrition Prediction System - Setup Guide

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Windows
run.bat

# macOS/Linux
chmod +x run.sh
./run.sh
```

The backend will start on `http://localhost:8000`

### 2. Frontend Setup

```bash
# In project root
npm install
npm run dev
```

The frontend will start on `http://localhost:8080`

---

## Detailed Setup Instructions

### Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **npm or pnpm**

### Backend Installation (Step by Step)

1. **Navigate to backend folder:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   # Windows
   python -m venv venv
   venv\Scripts\activate

   # macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

   **Key Dependencies:**
   - FastAPI 0.109.0 - Web framework
   - scikit-learn 1.6.1 - ML model support (exact version required)
   - XGBoost 3.0+ - ML model component
   - pandas 2.2.0 - Data processing
   - google-generativeai - Gemini API for explanations

4. **Configure environment variables:**
   ```bash
   # Copy example file
   cp .env.example .env
   ```

   Edit `.env` and set:
   ```
   GEMINI_API_KEY=your_gemini_api_key_here
   MODEL_PATH=../ML_MODEL/attrition_pipeline.pkl
   HOST=0.0.0.0
   PORT=8000
   ```

   **Note:** The Gemini API key from the root `.env` has already been copied to `backend/.env`

5. **Test the model:**
   ```bash
   python test_model.py
   ```

   You should see:
   ```
   [SUCCESS] Model loaded successfully!
   Model type: <class 'sklearn.pipeline.Pipeline'>
   [OK] Model has predict() method
   [OK] Model has predict_proba() method
   ```

6. **Start the server:**
   ```bash
   python main.py
   ```

   Or use uvicorn directly:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

### Frontend Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**

   Edit `.env` in project root (already configured):
   ```
   VITE_GEMINI_API_KEY=your_gemini_api_key
   VITE_API_URL=http://localhost:8000
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

---

## Testing the System

### 1. Health Check

Open browser: `http://localhost:8000/health`

Expected response:
```json
{
  "status": "healthy",
  "model_loaded": true,
  "gemini_configured": true
}
```

### 2. Interactive API Docs

Open: `http://localhost:8000/docs`

This provides Swagger UI for testing all endpoints.

### 3. Test with Sample Data

Use the provided `backend/sample_employees.csv`:

```bash
curl -X POST "http://localhost:8000/predict" \
  -F "file=@backend/sample_employees.csv"
```

Or use the frontend at `http://localhost:8080`:
1. Upload `sample_employees.csv`
2. Click "ML Model" button
3. Click "Predict Attrition Risk"

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Frontend (React)                   │
│                  Port: 8080 / 5173                   │
│  - File upload (CSV)                                 │
│  - Toggle: ML Model / Gemini AI                      │
│  - Risk visualization                                │
│  - AI explanation on-demand                          │
└─────────────────┬───────────────────────────────────┘
                  │ HTTP/REST API
                  ▼
┌─────────────────────────────────────────────────────┐
│              Backend (FastAPI)                       │
│                   Port: 8000                         │
│  Endpoints:                                          │
│  - POST /predict        (CSV upload)                 │
│  - POST /predict/json   (JSON payload)               │
│  - POST /explain        (Single explanation)         │
│  - POST /explain/batch  (Batch explanations)         │
│  - GET  /health         (Health check)               │
└────────────┬──────────────────┬─────────────────────┘
             │                  │
             ▼                  ▼
   ┌─────────────────┐   ┌────────────────────┐
   │   ML Pipeline   │   │   Gemini API       │
   │  (scikit-learn  │   │  (Explanations)    │
   │   + XGBoost)    │   │                    │
   └─────────────────┘   └────────────────────┘
          │
          ▼
   attrition_pipeline.pkl
```

---

## Key Features

### 1. ML Model is Source of Truth
- Predictions come from trained `attrition_pipeline.pkl`
- Risk score = probability × 100
- Risk levels: Low (<30), Medium (30-60), High (>60)

### 2. Gemini AI for Explanations ONLY
- Generates human-readable HR insights
- Provides actionable recommendations
- Optional on-demand per employee

### 3. Fallback Mechanism
- If backend offline → fallback to Gemini for predictions
- If Gemini unavailable → rule-based explanations

### 4. UI Features
- Toggle between ML Model and Gemini AI
- Backend health indicator
- "Get AI Insights" button per employee
- Real-time risk visualizations

---

## CSV Format

Your CSV must have these exact columns (spaces don't matter):

```csv
EmployeeID, Name, Age, Gender, MaritalStatus, Department, JobLevel,
MonthlyIncome, OverTime, DistanceFromHome, EnvironmentSatisfaction,
JobSatisfaction, WorkLifeBalance, NumCompaniesWorked, PercentSalaryHike,
PerformanceRating, TrainingTimesLastYear, YearsAtCompany,
YearsInCurrentRole, YearsSinceLastPromotion, YearsWithCurrManager
```

**Sample row:**
```csv
1,John Doe,24,Male,Single,Sales,1,42000,Yes,15,2,2,3,3,11,3,2,1,1,0,1
```

---

## Troubleshooting

### Issue: "Model failed to load"
**Solution:**
- Ensure scikit-learn version is exactly 1.6.1:
  ```bash
  pip install scikit-learn==1.6.1
  ```
- Verify XGBoost is installed:
  ```bash
  pip install xgboost
  ```

### Issue: "Backend offline" in UI
**Solution:**
- Check if backend is running: `curl http://localhost:8000/health`
- Check CORS settings in `backend/config.py`
- Verify `VITE_API_URL` in `.env`

### Issue: "Gemini API error"
**Solution:**
- Verify API key in `backend/.env`
- Check API quota/billing
- Try fallback mode (works without Gemini)

### Issue: "Missing columns" error
**Solution:**
- Verify CSV has all required columns
- Check for extra spaces in column names
- Use sample CSV as reference

---

## API Response Format

### Prediction Response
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

### Explanation Response
```json
{
  "employee_id": 1,
  "explanation": "This employee shows high attrition risk primarily due to low job satisfaction (2/4), short tenure (1 year), and regular overtime work.",
  "recommendations": [
    "Schedule a one-on-one to discuss job satisfaction and career goals",
    "Review workload and overtime requirements",
    "Implement an enhanced onboarding follow-up program"
  ]
}
```

---

## Production Deployment

### Backend
```bash
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Frontend
```bash
npm run build
# Serve dist/ folder with nginx or other web server
```

### Environment Variables for Production
- Set proper CORS origins in `backend/config.py`
- Use environment variables (not .env file)
- Enable HTTPS
- Use a reverse proxy (nginx)

---

## Support

For issues:
1. Check logs: Backend terminal and browser console
2. Verify all dependencies installed
3. Test health endpoint
4. Try sample CSV file

## License

MIT License
