# PersonaIQ — Introvert vs Extrovert Predictor

A full-stack ML web application that predicts whether a person is an **Introvert** or **Extrovert** based on 7 behavioural features.

**Stack:** Python · Flask · scikit-learn · HTML/CSS/JavaScript

---

## Project Structure

```
PersonaIQ/
│
├── app.py               ← Flask web server (routes + prediction logic)
├── train_model.py       ← One-time script to train & save the ML model
├── requirements.txt     ← Python dependencies
├── train.csv            ← ⚠️  YOU MUST ADD THIS FILE (your dataset)
│
├── model/
│   └── model.pkl        ← Saved model (auto-created by train_model.py)
│
├── templates/
│   └── index.html       ← Main web page (Jinja2 template)
│
└── static/
    ├── css/
    │   └── style.css    ← All styles
    └── js/
        └── main.js      ← Quiz logic, API calls, result rendering
```

---

## Setup & Run (Step-by-Step)

### 1. Open the project in VS Code

```
File → Open Folder → select PersonaIQ/
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it:
- **Windows:**  `venv\Scripts\activate`
- **Mac/Linux:** `source venv/bin/activate`

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Add your dataset

Place your **`train.csv`** file in the **root** of the project folder (next to `app.py`).

The CSV must have these columns:
| Column | Type | Example values |
|--------|------|----------------|
| `id` | int | 0, 1, 2 … |
| `Time_spent_Alone` | float | 0–11 |
| `Stage_fear` | string | `Yes` / `No` |
| `Social_event_attendance` | float | 0–10 |
| `Going_outside` | float | 0–7 |
| `Drained_after_socializing` | string | `Yes` / `No` |
| `Friends_circle_size` | float | 0–15 |
| `Post_frequency` | float | 0–10 |
| `Personality` | string | `Introvert` / `Extrovert` |

### 5. Train the model

```bash
python train_model.py
```

You should see output like:
```
Random Forest Accuracy : 0.9584
Logistic Regression Accuracy: 0.9584
✅  Saved → model/model.pkl
Now run:  python app.py
```

### 6. Start the web server

```bash
python app.py
```

### 7. Open in browser

```
http://127.0.0.1:5000
```

---

## Features

- **7-step interactive quiz** with sliders and toggle cards
- **Animated progress bar** throughout the quiz
- **Real ML prediction** using your trained Random Forest model
- **Confidence score** shown for each prediction
- **Dual model comparison** — RF vs Logistic Regression
- **Feature importance bars** showing what drove the prediction
- **Personality trait cards** tailored to the result
- **Responsive design** — works on mobile and desktop
- **Dark-themed UI** — professional and modern

---

## Models Used

| Model | Accuracy | Notes |
|-------|----------|-------|
| Random Forest (100 trees) | ~95.8% | Primary predictor, provides feature importances |
| Logistic Regression | ~95.8% | Secondary validator with StandardScaler |

---

## API Endpoint

`POST /predict`

**Request body (JSON):**
```json
{
  "time_alone":     5,
  "stage_fear":     "Yes",
  "social_events":  3,
  "going_outside":  3,
  "drained":        "Yes",
  "friends":        5,
  "post_frequency": 2
}
```

**Response:**
```json
{
  "label":               "Introvert",
  "confidence":          92.3,
  "proba":               {"Introvert": 92.3, "Extrovert": 7.7},
  "lr_label":            "Introvert",
  "lr_confidence":       88.1,
  "feature_importances": {
    "Drained_after_socializing": 28.4,
    "Time_spent_Alone":          21.1,
    ...
  },
  "rf_accuracy": 95.84,
  "lr_accuracy": 95.84
}
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `model.pkl not found` | Run `python train_model.py` first |
| `train.csv not found` | Place your dataset file in the project root |
| Port already in use | Change port in `app.py`: `app.run(port=5001)` |
| Module not found | Make sure venv is activated and `pip install -r requirements.txt` ran |
