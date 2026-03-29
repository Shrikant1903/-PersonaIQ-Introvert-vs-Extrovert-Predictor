"""
train_model.py
Run this ONCE to train the model on your train.csv and save it as model/model.pkl
Usage: python train_model.py
"""

import pandas as pd
import pickle
import os
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report

# ── Load data ──────────────────────────────────────────────────────────────────
CSV_PATH = "train.csv"   # put your train.csv in the project root

if not os.path.exists(CSV_PATH):
    raise FileNotFoundError(
        f"'{CSV_PATH}' not found. Please place train.csv in the project root folder."
    )

df = pd.read_csv(CSV_PATH)
print(f"Loaded {len(df)} rows.")

# ── Preprocessing ──────────────────────────────────────────────────────────────
df.drop("id", axis=1, inplace=True, errors="ignore")
df.dropna(inplace=True)
print(f"After dropping NaN: {len(df)} rows.")

le_stage      = LabelEncoder()
le_drained    = LabelEncoder()
le_personality = LabelEncoder()

df["Stage_fear"]               = le_stage.fit_transform(df["Stage_fear"])
df["Drained_after_socializing"]= le_drained.fit_transform(df["Drained_after_socializing"])
df["Personality"]              = le_personality.fit_transform(df["Personality"])

# ── Features / target ──────────────────────────────────────────────────────────
FEATURES = [
    "Time_spent_Alone",
    "Stage_fear",
    "Social_event_attendance",
    "Going_outside",
    "Drained_after_socializing",
    "Friends_circle_size",
    "Post_frequency",
]

X = df[FEATURES]
y = df["Personality"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# ── Scaler ─────────────────────────────────────────────────────────────────────
scaler = StandardScaler()
X_train_sc = scaler.fit_transform(X_train)
X_test_sc  = scaler.transform(X_test)

# ── Random Forest (best performer) ────────────────────────────────────────────
rf = RandomForestClassifier(n_estimators=100, random_state=42)
rf.fit(X_train, y_train)
rf_acc = accuracy_score(y_test, rf.predict(X_test))
print(f"\nRandom Forest Accuracy : {rf_acc:.4f}")
print(classification_report(y_test, rf.predict(X_test),
                             target_names=le_personality.classes_))

# ── Logistic Regression ────────────────────────────────────────────────────────
lr = LogisticRegression(max_iter=1000, random_state=42)
lr.fit(X_train_sc, y_train)
lr_acc = accuracy_score(y_test, lr.predict(X_test_sc))
print(f"Logistic Regression Accuracy: {lr_acc:.4f}")

# ── Save everything ────────────────────────────────────────────────────────────
os.makedirs("model", exist_ok=True)

payload = {
    "rf_model"         : rf,
    "lr_model"         : lr,
    "scaler"           : scaler,
    "le_stage"         : le_stage,
    "le_drained"       : le_drained,
    "le_personality"   : le_personality,
    "features"         : FEATURES,
    "rf_accuracy"      : round(rf_acc * 100, 2),
    "lr_accuracy"      : round(lr_acc * 100, 2),
}

with open("model/model.pkl", "wb") as f:
    pickle.dump(payload, f)

print("\n✅  Saved → model/model.pkl")
print("Now run:  python app.py")
