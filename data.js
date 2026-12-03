// ===============================================
// data.js
// All the lists, test users and starting data.
// The data is saved in the browser (localStorage),
// so the site works without a server or database.
// TEST DATA ONLY - no real personal information.
// ===============================================

const ROLES = {
  requester: "Requester",
  engineer: "AI Foundry Engineer",
  dpm: "Digital Project Manager",
  governance: "Governance Panel"
};

// Our team members are the test accounts (emails are made up)
const USERS = [
  { id: 1, name: "Abir Sezan", email: "abir@test.example", role: "requester", area: "Finance" },
  { id: 2, name: "Fahmeda Akther Ema", email: "fahmeda@test.example", role: "requester", area: "HR" },
  { id: 3, name: "Muhtasib Lian", email: "muhtasib@test.example", role: "engineer" },
  { id: 4, name: "Sayed Ahmed Mustafa", email: "sayed@test.example", role: "engineer" },
  { id: 5, name: "Muzahidur Rashid Sadath", email: "muzahidur@test.example", role: "dpm" },
  { id: 6, name: "Mahfuzur Rahman", email: "mahfuzur@test.example", role: "governance" }
];

const PASSWORD = "Password1!";

// The stages an opportunity goes through (from the PID)
const STAGES = ["Submitted", "Triage", "Backlog", "Discovery", "In delivery", "Live", "Closed"];

const BUSINESS_AREAS = ["Estates", "IT/Digital", "Legal", "Procurement", "HR", "Finance", "Student Services", "Academic Schools", "Other"];

const CATEGORIES = ["Spreadsheet replacement", "Process automation", "Reporting improvement", "AI assistant", "Workflow digitisation", "Manual administration"];

const BENEFIT_TYPES = ["Efficiency", "Financial", "Service", "Risk", "Data", "Strategic"];

// The 5 triage criteria from the PID.
// "lowerIsBetter" means a high score is bad (e.g. very complex = lower priority)
const CRITERIA = [
  { key: "strategic", label: "Strategic alignment", lowerIsBetter: false },
  { key: "benefit", label: "Benefit potential", lowerIsBetter: false },
  { key: "complexity", label: "Complexity", lowerIsBetter: true },
  { key: "resource", label: "Resource requirements", lowerIsBetter: true },
  { key: "speed", label: "Speed to value", lowerIsBetter: false }
];

const DEFAULT_WEIGHTS = { strategic: 25, benefit: 25, complexity: 15, resource: 15, speed: 20 };

// Words we look for to suggest a category (simple keyword matching, no AI service)
const CATEGORY_WORDS = {
  "Spreadsheet replacement": ["spreadsheet", "excel", "workbook", "tracker", "csv"],
  "Process automation": ["automate", "automation", "manual", "repetitive", "reminder", "chase"],
  "Reporting improvement": ["report", "dashboard", "kpi", "figures", "power bi", "metrics"],
  "AI assistant": ["chatbot", "assistant", "copilot", "questions", "faq", "knowledge"],
  "Workflow digitisation": ["paper", "form", "approval", "approve", "sign", "pdf", "scan"],
  "Manual administration": ["admin", "data entry", "re-key", "rekey", "duplicate", "filing"]
};

// Starting opportunities so the site isn't empty
function makeStartingData() {
  const opps = [
    { title: "Replace the supplier invoice tracker spreadsheet", area: "Finance", category: "Spreadsheet replacement", stage: "Live", requester: 1, engineer: 3, scores: { strategic: 4, benefit: 5, complexity: 2, resource: 2, speed: 5 }, hours: 60, date: "2026-10-05",
      description: "Invoices are logged in a shared Excel workbook and chased by email. Totals are re-keyed into the month-end report." },
    { title: "Automate contract renewal reminders", area: "Legal", category: "Process automation", stage: "In delivery", requester: 1, engineer: 4, scores: { strategic: 4, benefit: 4, complexity: 2, resource: 2, speed: 4 }, hours: 20, date: "2026-10-08",
      description: "Contract expiry dates sit in a spreadsheet and renewals get missed. We want automatic reminders before expiry." },
    { title: "HR onboarding checklist workflow", area: "HR", category: "Workflow digitisation", stage: "Discovery", requester: 2, engineer: 3, scores: { strategic: 5, benefit: 4, complexity: 3, resource: 3, speed: 3 }, hours: 35, date: "2026-10-12",
      description: "New starter forms are paper and PDF, signed and scanned, then typed into the HR system." },
    { title: "Estates room booking questions assistant", area: "Estates", category: "AI assistant", stage: "Backlog", requester: 2, engineer: null, scores: { strategic: 3, benefit: 3, complexity: 4, resource: 3, speed: 3 }, hours: 25, date: "2026-10-15",
      description: "Staff email the same room booking questions every week. An assistant could answer the common questions." },
    { title: "Procurement spend dashboard", area: "Procurement", category: "Reporting improvement", stage: "Backlog", requester: 1, engineer: null, scores: { strategic: 4, benefit: 3, complexity: 2, resource: 2, speed: 4 }, hours: 15, date: "2026-10-20",
      description: "Monthly spend figures are put together by hand from three exports into a report for the panel." },
    { title: "IT laptop return chasing", area: "IT/Digital", category: "Process automation", stage: "Triage", requester: 2, engineer: null, scores: { strategic: 2, benefit: 3, complexity: 2, resource: 1, speed: 5 }, hours: 10, date: "2026-11-02",
      description: "Leavers don't return laptops on time. The service desk sends reminders by hand and updates a tracker." },
    { title: "Student enquiry sorting for Student Services", area: "Student Services", category: "AI assistant", stage: "Submitted", requester: 2, engineer: null, scores: null, hours: 80, date: "2026-11-18",
      description: "Thousands of student emails arrive each term and are sorted by hand. Could an assistant suggest the right team?" },
    { title: "Timetable change notifications", area: "Academic Schools", category: "Process automation", stage: "Submitted", requester: 1, engineer: null, scores: null, hours: 12, date: "2026-11-24",
      description: "School admins copy timetable changes into emails to students by hand. It's repetitive and easy to get wrong." },
    { title: "Duplicate data entry in expenses", area: "Finance", category: "Manual administration", stage: "Closed", requester: 1, engineer: 4, scores: { strategic: 3, benefit: 4, complexity: 1, resource: 1, speed: 5 }, hours: 30, date: "2026-10-01",
      description: "Expenses claims are re-keyed from the form into the finance system and a tracking spreadsheet." }
  ];

  const data = { opportunities: [], benefits: [], history: [], weights: { ...DEFAULT_WEIGHTS }, nextId: 1 };

  opps.forEach(function (o) {
    const id = data.nextId++;
    data.opportunities.push({
      id: id,
      ref: "AIF-" + String(id).padStart(4, "0"),
      title: o.title,
      description: o.description,
      area: o.area,
      category: o.category,
      stage: o.stage,
      requester: o.requester,
      engineer: o.engineer,
      scores: o.scores,
      hoursPerMonth: o.hours,
      personalData: "Internal only",
      created: o.date
    });
    data.history.push({ oppId: id, user: o.requester, text: "Submitted through the Digital Front Door", date: o.date });
  });

  const startingBenefits = [
    [1, "Efficiency", "Realised", 520, 0, "Invoice logging and chasing time removed", "2026-11-10"],
    [1, "Financial", "Estimated", 0, 4000, "Late payment charges avoided", "2026-11-14"],
    [1, "Risk", "Realised", 0, 0, "Audit trail for every invoice", "2026-11-12"],
    [2, "Risk", "Estimated", 0, 6000, "Fewer unwanted auto-renewals", "2026-11-03"],
    [2, "Efficiency", "Estimated", 180, 0, "No more manual diary checks", "2026-11-03"],
    [3, "Efficiency", "Estimated", 300, 0, "No re-keying into HR system", "2026-11-20"],
    [3, "Service", "Estimated", 0, 0, "New starters get kit on day one", "2026-11-20"],
    [9, "Efficiency", "Realised", 340, 0, "Re-keying removed", "2026-10-28"],
    [9, "Data", "Realised", 0, 0, "One source of expenses data", "2026-10-28"]
  ];
  startingBenefits.forEach(function (b) {
    data.benefits.push({ oppId: b[0], type: b[1], kind: b[2], hours: b[3], pounds: b[4], description: b[5], date: b[6] });
  });

  return data;
}

// ---------- Saving and loading ----------
const SAVE_KEY = "aiFoundryData_v3";

function loadData() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    // localStorage might be blocked - we just start fresh
  }
  return makeStartingData();
}

function saveData() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(db));
  } catch (e) {
    // if saving fails the site still works until the page is refreshed
  }
}

function resetData() {
  db = makeStartingData();
  saveData();
}

// "db" is our whole database while the page is open
let db = loadData();
