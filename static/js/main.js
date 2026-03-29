/* ================================================================
   PersonaIQ — main.js
   Handles: step navigation, form state, API call, result render
   ================================================================ */

// ── State ────────────────────────────────────────────────────────
const state = {
  time_alone:    5,
  stage_fear:    null,   // "Yes" | "No"
  social_events: 3,
  going_outside: 3,
  drained:       null,   // "Yes" | "No"
  friends:       5,
  post_frequency:3,
};

const TOTAL_STEPS = 7;
let currentStep  = 1;

// ── Navigation ───────────────────────────────────────────────────
function goStep(n) {
  document.getElementById("step-" + currentStep).classList.remove("active");
  document.getElementById("step-" + n).classList.add("active");
  currentStep = n;

  const pct = ((n - 1) / TOTAL_STEPS) * 100;
  document.getElementById("progress-bar").style.width = pct + "%";
  document.getElementById("progress-label").textContent = `Step ${n} of ${TOTAL_STEPS}`;

  document.getElementById("quiz-section").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ── Slider update ────────────────────────────────────────────────
function sliderUpdate(stateKey, inputId) {
  const val = parseInt(document.getElementById(inputId).value);
  state[stateKey] = val;
  document.getElementById("val-" + stateKey).textContent = val;
  updateSliderBackground(inputId);
}

function updateSliderBackground(inputId) {
  const el  = document.getElementById(inputId);
  const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.background = `linear-gradient(90deg, var(--accent) ${pct}%, var(--bg3) ${pct}%)`;
}

// Initialise slider backgrounds on load
window.addEventListener("DOMContentLoaded", () => {
  ["q-time","q-social","q-outside","q-friends","q-post"].forEach(id => {
    updateSliderBackground(id);
  });
});

// ── Toggle cards ─────────────────────────────────────────────────
function pickToggle(stateKey, value, suffix) {
  // Deselect siblings
  document.querySelectorAll(`[id^="tc-${stateKey}-"]`).forEach(el => el.classList.remove("selected"));
  // Select chosen
  document.getElementById("tc-" + suffix).classList.add("selected");
  state[stateKey === "stage" ? "stage_fear" : "drained"] = value;
  // Enable Next button
  const btnId = stateKey === "stage" ? "btn-2" : "btn-5";
  const btn   = document.getElementById(btnId);
  if (btn) btn.disabled = false;
}

// ── Submit quiz ──────────────────────────────────────────────────
async function submitQuiz() {
  // Sync slider values (in case user never moved them)
  state.time_alone     = parseInt(document.getElementById("q-time").value);
  state.social_events  = parseInt(document.getElementById("q-social").value);
  state.going_outside  = parseInt(document.getElementById("q-outside").value);
  state.friends        = parseInt(document.getElementById("q-friends").value);
  state.post_frequency = parseInt(document.getElementById("q-post").value);

  // Validate toggle fields
  if (!state.stage_fear) { alert("Please answer the stage fright question (Step 2)."); goStep(2); return; }
  if (!state.drained)    { alert("Please answer the drained question (Step 5).");      goStep(5); return; }

  // Loading state
  const btnText    = document.getElementById("btn-submit-text");
  const btnSpinner = document.getElementById("btn-spinner");
  btnText.textContent = "Analysing…";
  btnSpinner.classList.remove("hidden");
  document.getElementById("btn-submit").disabled = true;

  // Build payload matching app.py expected keys
  const payload = {
    time_alone:     state.time_alone,
    stage_fear:     state.stage_fear,
    social_events:  state.social_events,
    going_outside:  state.going_outside,
    drained:        state.drained,
    friends:        state.friends,
    post_frequency: state.post_frequency,
  };

  try {
    const resp = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await resp.json();

    if (data.error) throw new Error(data.error);

    renderResult(data);

  } catch (err) {
    alert("Prediction failed: " + err.message + "\n\nMake sure you ran train_model.py first.");
    btnText.textContent = "Analyse My Personality ✨";
    btnSpinner.classList.add("hidden");
    document.getElementById("btn-submit").disabled = false;
  }
}

// ── Render result ────────────────────────────────────────────────
function renderResult(data) {
  const isIntro = data.label === "Introvert";
  const cls     = isIntro ? "is-intro" : "is-extro";

  // Scroll & show section
  document.getElementById("quiz-section").classList.add("hidden");
  const sec = document.getElementById("result-section");
  sec.classList.remove("hidden");
  sec.scrollIntoView({ behavior: "smooth", block: "start" });

  // Progress bar full
  document.getElementById("progress-bar").style.width = "100%";

  // Hero card
  const hero = document.getElementById("result-hero");
  hero.className = "result-hero " + cls;

  const badge = document.getElementById("result-badge");
  badge.className = "result-badge " + cls;
  badge.textContent = data.label;

  document.getElementById("result-type").textContent =
    isIntro ? "The Reflective Soul" : "The Social Dynamo";

  document.getElementById("result-conf").innerHTML =
    `Random Forest confidence: <strong>${data.confidence}%</strong>`;

  // Probability bar
  const introProba = data.proba["Introvert"] ?? 0;
  const extroProba = data.proba["Extrovert"] ?? 0;
  setTimeout(() => {
    document.getElementById("proba-intro").style.width = introProba + "%";
    document.getElementById("proba-extro").style.width = extroProba + "%";
  }, 120);
  document.getElementById("proba-nums").innerHTML =
    `<span>${introProba}%</span><span>${extroProba}%</span>`;

  // Description
  document.getElementById("result-desc").textContent = isIntro
    ? "You recharge in solitude, prefer deep one-on-one connections, and have a vivid inner world. Introversion is your strength — creativity, focus, and empathy flow naturally from it."
    : "You gain energy from people and thrive in dynamic social environments. Your extroversion fuels leadership, charisma, and the ability to make everyone feel included.";

  // Model agreement
  const agree = data.label === data.lr_label;
  document.getElementById("model-agreement").innerHTML = `
    <span class="agree-icon">${agree ? "🤝" : "⚖️"}</span>
    <span class="agree-text">
      <strong>${agree ? "Both models agree:" : "Models differ:"}</strong>&nbsp;
      Random Forest says <em>${data.label}</em> (${data.confidence}%) &nbsp;·&nbsp;
      Logistic Regression says <em>${data.lr_label}</em> (${data.lr_confidence}%)
    </span>`;

  // Trait cards
  const introTraits = [
    { ico:"🧠", name:"Deep Thinker",      desc:"You reflect before speaking and love thoughtful, meaningful conversations." },
    { ico:"🎨", name:"Creative Focus",    desc:"Solitude sparks your best creative work and imaginative ideas." },
    { ico:"🤝", name:"Selective Bonds",   desc:"You value a few deeply loyal friendships over a large social circle." },
    { ico:"🔋", name:"Solo Recharger",    desc:"Alone time is essential for you to feel calm and recharged." },
  ];
  const extroTraits = [
    { ico:"⚡", name:"Social Energy",     desc:"Being around others fills you with excitement and enthusiasm." },
    { ico:"🎤", name:"Confident Speaker", desc:"You're at ease in front of crowds and love sharing your ideas out loud." },
    { ico:"🌐", name:"Wide Network",      desc:"You build and maintain large, vibrant social connections effortlessly." },
    { ico:"🎉", name:"Event Energiser",   desc:"Parties and group gatherings are where you feel most alive and inspired." },
  ];

  const traits = isIntro ? introTraits : extroTraits;
  document.getElementById("traits-grid").innerHTML = traits.map(t => `
    <div class="trait-card">
      <div class="trait-ico">${t.ico}</div>
      <div class="trait-name">${t.name}</div>
      <div class="trait-desc">${t.desc}</div>
    </div>`).join("");

  // Feature importance bars
  const fi    = data.feature_importances;
  const maxFI = Math.max(...Object.values(fi));
  const niceName = {
    "Time_spent_Alone"          : "Time Spent Alone",
    "Stage_fear"                : "Stage Fright",
    "Social_event_attendance"   : "Social Event Attendance",
    "Going_outside"             : "Going Outside",
    "Drained_after_socializing" : "Drained After Socialising",
    "Friends_circle_size"       : "Friends Circle Size",
    "Post_frequency"            : "Social Media Posting",
  };

  const sorted = Object.entries(fi).sort((a,b) => b[1] - a[1]);

  document.getElementById("fi-bars").innerHTML = sorted.map(([key, pct]) => `
    <div class="fi-row">
      <div class="fi-label">${niceName[key] ?? key}</div>
      <div class="fi-track">
        <div class="fi-fill" style="width:0%" data-target="${(pct/maxFI*100).toFixed(1)}%"></div>
      </div>
      <div class="fi-pct">${pct}%</div>
    </div>`).join("");

  // Animate bars after paint
  setTimeout(() => {
    document.querySelectorAll(".fi-fill").forEach(el => {
      el.style.width = el.dataset.target;
    });
  }, 200);
}

// ── Restart ──────────────────────────────────────────────────────
function restartQuiz() {
  // Reset state
  state.stage_fear = null;
  state.drained    = null;
  currentStep      = 1;

  // Reset sliders
  document.getElementById("q-time").value   = 5;
  document.getElementById("q-social").value = 3;
  document.getElementById("q-outside").value= 3;
  document.getElementById("q-friends").value= 5;
  document.getElementById("q-post").value   = 3;
  ["val-time","val-social","val-outside","val-friends","val-post"].forEach((id,i) => {
    document.getElementById(id).textContent = [5,3,3,5,3][i];
  });
  ["q-time","q-social","q-outside","q-friends","q-post"].forEach(updateSliderBackground);

  // Reset toggles
  document.querySelectorAll(".toggle-card").forEach(el => el.classList.remove("selected"));
  document.getElementById("btn-2").disabled = true;
  document.getElementById("btn-5").disabled = true;

  // Reset submit button
  document.getElementById("btn-submit-text").textContent = "Analyse My Personality ✨";
  document.getElementById("btn-spinner").classList.add("hidden");
  document.getElementById("btn-submit").disabled = false;

  // Progress bar
  document.getElementById("progress-bar").style.width = "0%";
  document.getElementById("progress-label").textContent = "Step 1 of 7";

  // Switch sections
  document.getElementById("result-section").classList.add("hidden");
  document.getElementById("quiz-section").classList.remove("hidden");

  // Show step 1
  document.querySelectorAll(".step").forEach(s => s.classList.remove("active"));
  document.getElementById("step-1").classList.add("active");

  document.getElementById("quiz-section").scrollIntoView({ behavior: "smooth" });
}

// ── Smooth scroll helper ─────────────────────────────────────────
function smoothScroll(e, id) {
  e.preventDefault();
  document.getElementById(id).scrollIntoView({ behavior: "smooth" });
}

// ── Mobile hamburger menu ─────────────────────────────────────────
function toggleMenu() {
  const nl = document.querySelector(".nav-links");
  nl.style.display = nl.style.display === "flex" ? "none" : "flex";
  nl.style.flexDirection = "column";
  nl.style.position      = "absolute";
  nl.style.top           = "64px";
  nl.style.right         = "1.2rem";
  nl.style.background    = "#161921";
  nl.style.border        = "1px solid rgba(255,255,255,0.08)";
  nl.style.borderRadius  = "12px";
  nl.style.padding       = "1rem 1.5rem";
  nl.style.gap           = "1rem";
}
