"""
app.py  —  PersonaIQ Flask application
Run:  python app.py
Then open:  http://127.0.0.1:5000
"""

import os
import pickle
import numpy as np
from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

# ── Load model once at startup ─────────────────────────────────────────────────
MODEL_PATH = os.path.join("model", "model.pkl")

def load_model():
    if not os.path.exists(MODEL_PATH):
        return None
    with open(MODEL_PATH, "rb") as f:
        return pickle.load(f)

MODEL = load_model()


# ── Helpers ────────────────────────────────────────────────────────────────────
def encode_yes_no(value: str, le) -> int:
    """Map 'Yes'/'No' string through the saved LabelEncoder."""
    return int(le.transform([value])[0])


def make_prediction(form_data: dict) -> dict:
    """
    Accepts validated form values, returns a result dict with:
      label, confidence, rf_proba, lr_proba, feature_importances
    """
    if MODEL is None:
        raise RuntimeError("Model not loaded. Run train_model.py first.")

    rf    = MODEL["rf_model"]
    lr    = MODEL["lr_model"]
    sc    = MODEL["scaler"]
    le_st = MODEL["le_stage"]
    le_dr = MODEL["le_drained"]
    le_pe = MODEL["le_personality"]

    stage_fear_enc   = encode_yes_no(form_data["stage_fear"],   le_st)
    drained_enc      = encode_yes_no(form_data["drained"],      le_dr)

    features = np.array([[
        float(form_data["time_alone"]),
        stage_fear_enc,
        float(form_data["social_events"]),
        float(form_data["going_outside"]),
        drained_enc,
        float(form_data["friends"]),
        float(form_data["post_frequency"]),
    ]])

    # Random Forest prediction
    rf_pred  = rf.predict(features)[0]
    rf_proba = rf.predict_proba(features)[0]          # [class0_prob, class1_prob]

    # Logistic Regression prediction
    features_sc = sc.transform(features)
    lr_pred     = lr.predict(features_sc)[0]
    lr_proba    = lr.predict_proba(features_sc)[0]

    # Use RF as primary
    label      = le_pe.inverse_transform([rf_pred])[0]   # "Introvert" or "Extrovert"
    classes    = le_pe.classes_                           # e.g. ["Extrovert", "Introvert"]
    confidence = round(float(rf_proba[rf_pred]) * 100, 1)

    # Feature importances from RF
    fi = {
        name: round(float(imp) * 100, 1)
        for name, imp in zip(MODEL["features"], rf.feature_importances_)
    }

    # Per-class probabilities (nice labels)
    proba_dict = {cls: round(float(p) * 100, 1) for cls, p in zip(classes, rf_proba)}

    return {
        "label"              : label,
        "confidence"         : confidence,
        "proba"              : proba_dict,
        "lr_label"           : le_pe.inverse_transform([lr_pred])[0],
        "lr_confidence"      : round(float(lr_proba[lr_pred]) * 100, 1),
        "feature_importances": fi,
        "rf_accuracy"        : MODEL.get("rf_accuracy", "N/A"),
        "lr_accuracy"        : MODEL.get("lr_accuracy", "N/A"),
    }


# ── Routes ─────────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    model_ready = MODEL is not None
    return render_template("index.html", model_ready=model_ready)


@app.route("/predict", methods=["POST"])
def predict():
    if MODEL is None:
        return jsonify({
            "error": "Model not found. Please run train_model.py first."
        }), 503

    try:
        data = request.get_json(force=True)

        required = ["time_alone", "stage_fear", "social_events",
                    "going_outside", "drained", "friends", "post_frequency"]
        for key in required:
            if key not in data:
                return jsonify({"error": f"Missing field: {key}"}), 400

        result = make_prediction(data)
        return jsonify(result)

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/model-info")
def model_info():
    if MODEL is None:
        return jsonify({"error": "Model not loaded"}), 503
    return jsonify({
        "features"    : MODEL["features"],
        "rf_accuracy" : MODEL["rf_accuracy"],
        "lr_accuracy" : MODEL["lr_accuracy"],
    })


# ── Run ────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    if MODEL is None:
        print("⚠️  WARNING: model/model.pkl not found.")
        print("   Run  python train_model.py  first, then restart app.py\n")
    else:
        print(f"✅  Model loaded  |  RF acc: {MODEL['rf_accuracy']}%  "
              f"|  LR acc: {MODEL['lr_accuracy']}%")
    app.run(debug=True)
