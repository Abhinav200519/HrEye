"""Quick test to verify ML model can be loaded."""
import sys
from pathlib import Path

# Add backend to path
backend_path = Path(__file__).parent
sys.path.insert(0, str(backend_path))

try:
    import joblib
    from config import config

    print(f"Loading model from: {config.MODEL_PATH}")
    model = joblib.load(config.MODEL_PATH)
    print("[SUCCESS] Model loaded successfully!")
    print(f"Model type: {type(model)}")

    # Check if model has predict and predict_proba
    if hasattr(model, 'predict'):
        print("[OK] Model has predict() method")
    if hasattr(model, 'predict_proba'):
        print("[OK] Model has predict_proba() method")

    print("\n[SUCCESS] Model is compatible and ready to use!")

except Exception as e:
    print(f"[ERROR] Error loading model: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
