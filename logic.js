// ===============================================
// logic.js
// The "business rules": scoring, categories,
// who can move what, and adding up benefits.
// These are tested in tests.html
// ===============================================

// Work out a priority score from 0 to 100.
// Each criterion is scored 1-5. For "lower is better" ones we flip the score (6 - score).
function calculatePriority(scores, weights) {
  if (!scores) return null;
  let total = 0;
  let weightTotal = 0;

  for (const c of CRITERIA) {
    let score = Number(scores[c.key]);
    if (score < 1 || score > 5 || isNaN(score)) return null;
    if (c.lowerIsBetter) score = 6 - score;

    const weight = Number(weights[c.key]) || 0;
    total += ((score - 1) / 4) * weight; // turns 1..5 into 0..1
    weightTotal += weight;
  }

  if (weightTotal === 0) return null;
  return Math.round((total / weightTotal) * 100);
}

function priorityLabel(score) {
  if (score === null) return "Not scored";
  if (score >= 70) return "High";
  if (score >= 45) return "Medium";
  return "Low";
}

// Suggest a category by counting matching keywords
function suggestCategory(text) {
  text = String(text || "").toLowerCase();
  let best = null;
  let bestWords = [];

  for (const category in CATEGORY_WORDS) {
    const found = CATEGORY_WORDS[category].filter(function (word) {
      return text.includes(word);
    });
    if (found.length > bestWords.length) {
      best = category;
      bestWords = found;
    }
  }
  return { category: best, words: bestWords };
}

// Which stages can this user move an opportunity to?
function nextStages(user, opp) {
  const i = STAGES.indexOf(opp.stage);
  const options = [];

  if (user.role === "dpm") {
    // The Digital Project Manager runs triage and can move anything one step
    if (opp.stage === "Submitted") options.push("Triage");
    if (opp.stage === "Triage" && opp.scores) options.push("Backlog");
    if (i >= 2 && i < STAGES.length - 1) options.push(STAGES[i + 1]);
    if (i > 1) options.push(STAGES[i - 1]);
  }

  if (user.role === "engineer" && opp.engineer === user.id) {
    // Engineers move their own work through delivery
    if (opp.stage === "Backlog") options.push("Discovery");
    if (opp.stage === "Discovery") options.push("In delivery");
    if (opp.stage === "In delivery") options.push("Live");
    if (opp.stage === "Discovery" || opp.stage === "In delivery") options.push(STAGES[i - 1]);
  }

  // remove duplicates
  return options.filter(function (s, idx) { return options.indexOf(s) === idx; });
}

function canMove(user, opp, toStage) {
  return nextStages(user, opp).includes(toStage);
}

// Add up all the benefits by type, split into estimated and realised
function addUpBenefits(benefits) {
  const result = { total: { hoursRealised: 0, hoursEstimated: 0, poundsRealised: 0, poundsEstimated: 0 }, byType: {} };

  BENEFIT_TYPES.forEach(function (t) {
    result.byType[t] = { hoursRealised: 0, hoursEstimated: 0, poundsRealised: 0, poundsEstimated: 0, count: 0 };
  });

  benefits.forEach(function (b) {
    const row = result.byType[b.type];
    if (!row) return;
    const end = b.kind === "Realised" ? "Realised" : "Estimated";
    row["hours" + end] += Number(b.hours) || 0;
    row["pounds" + end] += Number(b.pounds) || 0;
    row.count++;
    result.total["hours" + end] += Number(b.hours) || 0;
    result.total["pounds" + end] += Number(b.pounds) || 0;
  });

  return result;
}

// Check the Digital Front Door form. Returns an object of error messages.
function checkRequestForm(form) {
  const errors = {};
  if (!form.title || form.title.trim().length < 5) errors.title = "Please give a short title (at least 5 characters).";
  if (!form.description || form.description.trim().length < 20) errors.description = "Please describe the problem (at least 20 characters).";
  if (!BUSINESS_AREAS.includes(form.area)) errors.area = "Please choose a business area.";
  if (!form.personalData) errors.personalData = "Please say if the process uses personal data.";
  if (form.hours !== "" && (isNaN(form.hours) || Number(form.hours) < 0)) errors.hours = "Hours must be a number, 0 or more.";
  return errors;
}

// Requesters only see their own requests. Everyone else sees all.
function visibleOpportunities(user, opportunities) {
  if (user.role === "requester") {
    return opportunities.filter(function (o) { return o.requester === user.id; });
  }
  return opportunities;
}

// Stop people typing HTML into the form and breaking the page (XSS protection)
function escapeHtml(text) {
  return String(text == null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Turn a list of objects into CSV text for exporting
function makeCsv(rows) {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  rows.forEach(function (row) {
    lines.push(headers.map(function (h) {
      const value = String(row[h] == null ? "" : row[h]);
      return /[",\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
    }).join(","));
  });
  return lines.join("\n");
}
