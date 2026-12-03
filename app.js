// ===============================================
// app.js
// Builds every page of the site and handles clicks.
// Pages are chosen by the part of the address after #
// e.g.  index.html#submit   or   index.html#opp-3
// ===============================================

let currentUser = null;
let stopCore = null;

// ---------- Small helper functions ----------
function $(id) { return document.getElementById(id); }
function userName(id) { const u = USERS.find(function (x) { return x.id === id; }); return u ? u.name : "—"; }
function initials(name) { return name.split(" ").map(function (w) { return w[0]; }).slice(0, 2).join(""); }
function today() { return new Date().toISOString().slice(0, 10); }
function niceDate(d) { return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
function money(n) { return "£" + Math.round(n).toLocaleString("en-GB"); }
function num(n) { return Math.round(n).toLocaleString("en-GB"); }
function findOpp(id) { return db.opportunities.find(function (o) { return o.id === Number(id); }); }
function priorityOf(opp) { return calculatePriority(opp.scores, db.weights); }

function addHistory(opp, text) {
  db.history.push({ oppId: opp.id, user: currentUser.id, text: text, date: today() });
}

function stageClass(stage) { return "stage-" + stage.toLowerCase().replace(/\s/g, "-"); }

function stageBadge(stage) {
  return '<span class="badge ' + stageClass(stage) + '">' + escapeHtml(stage) + "</span>";
}

function priorityBadge(opp) {
  const p = priorityOf(opp);
  if (p === null) return '<span class="prio none">Not scored</span>';
  return '<span class="prio ' + priorityLabel(p).toLowerCase() + '"><b>' + p + "</b> " + priorityLabel(p) + "</span>";
}

// ---------- Menu for each role ----------
const MENUS = {
  requester: [["submit", "✦", "Submit a request"], ["mine", "◈", "My requests"]],
  engineer: [["work", "⚙", "My work"], ["board", "▦", "Pipeline board"], ["dashboard", "◔", "Dashboard"], ["submit", "✦", "Submit a request"]],
  dpm: [["triage", "⚖", "Triage queue"], ["board", "▦", "Pipeline board"], ["all", "☰", "Prioritised backlog"], ["dashboard", "◔", "Dashboard"], ["settings", "⚙", "Triage weights"], ["submit", "✦", "Submit a request"]],
  governance: [["dashboard", "◔", "Dashboard"], ["board", "▦", "Pipeline board"], ["all", "☰", "All opportunities"]]
};
const HOME = { requester: "mine", engineer: "work", dpm: "triage", governance: "dashboard" };

// =================================================
// LOGIN
// =================================================
function showLogin() {
  currentUser = null;
  $("appScreen").hidden = true;
  $("loginScreen").hidden = false;
  stopCore = start3DCore($("coreCanvas"));

  $("accountList").innerHTML = USERS.map(function (u) {
    return '<button class="account" data-tilt="14" data-email="' + u.email + '">' +
      '<span class="avatar">' + initials(u.name) + "</span>" +
      "<span><small>" + ROLES[u.role] + "</small><strong>" + u.name + "</strong></span></button>";
  }).join("");
}

function logIn(email, password) {
  const user = USERS.find(function (u) { return u.email.toLowerCase() === String(email).trim().toLowerCase(); });
  if (!user || password !== PASSWORD) {
    $("loginError").textContent = "Email or password is wrong.";
    $("loginForm").classList.remove("shake");
    void $("loginForm").offsetWidth; // restart the shake animation
    $("loginForm").classList.add("shake");
    return;
  }
  currentUser = user;
  try { sessionStorage.setItem("aiFoundryUser", user.id); } catch (e) { /* ignore */ }
  if (stopCore) stopCore();
  $("loginScreen").classList.add("leaving");
  setTimeout(function () {
    $("loginScreen").classList.remove("leaving");
    $("loginScreen").hidden = true;
    $("appScreen").hidden = false;
    setUpSidebar();
    location.hash = HOME[user.role];
    showPage();
  }, 450);
}

$("loginForm").addEventListener("submit", function (e) {
  e.preventDefault();
  logIn($("email").value, $("password").value);
});

$("accountList").addEventListener("click", function (e) {
  const btn = e.target.closest(".account");
  if (btn) logIn(btn.dataset.email, PASSWORD);
});

$("logoutBtn").addEventListener("click", function () {
  try { sessionStorage.removeItem("aiFoundryUser"); } catch (e) { /* ignore */ }
  location.hash = "";
  showLogin();
});

$("resetBtn").addEventListener("click", function () {
  resetData();
  showToast("Data reset to the starting test data");
  showPage();
});

function setUpSidebar() {
  $("myName").textContent = currentUser.name;
  $("myRole").textContent = ROLES[currentUser.role];
  $("myAvatar").textContent = initials(currentUser.name);
  $("nav").innerHTML = MENUS[currentUser.role].map(function (m) {
    return '<a href="#' + m[0] + '" data-page="' + m[0] + '"><span class="icon">' + m[1] + "</span>" + m[2] + "</a>";
  }).join("");
}

// =================================================
// PAGE SWITCHING
// =================================================
window.addEventListener("hashchange", function () { if (currentUser) showPage(); });

function showPage() {
  const hash = location.hash.slice(1) || HOME[currentUser.role];
  const page = hash.split("-")[0];
  const id = hash.split("-")[1];

  // highlight the menu item
  document.querySelectorAll("#nav a").forEach(function (a) {
    a.classList.toggle("active", a.dataset.page === page);
  });

  const view = $("view");
  view.classList.remove("page-in");
  void view.offsetWidth; // restart the page animation
  view.classList.add("page-in");

  if (page === "submit") view.innerHTML = submitPage();
  else if (page === "mine") view.innerHTML = listPage("My requests", "Everything you've sent to the AI Foundry and where it's got to.", visibleOpportunities(currentUser, db.opportunities));
  else if (page === "work") view.innerHTML = listPage("My work", "Opportunities assigned to you. Move them along and record benefits as you find them.", db.opportunities.filter(function (o) { return o.engineer === currentUser.id; }));
  else if (page === "triage") view.innerHTML = listPage("Triage queue", "New requests from the Digital Front Door. Score each one, then accept or reject it.", db.opportunities.filter(function (o) { return o.stage === "Submitted" || o.stage === "Triage"; }));
  else if (page === "all") view.innerHTML = listPage("Prioritised backlog", "Every opportunity, highest priority first.", db.opportunities, true);
  else if (page === "board") view.innerHTML = boardPage();
  else if (page === "dashboard") view.innerHTML = dashboardPage();
  else if (page === "settings") view.innerHTML = settingsPage();
  else if (page === "opp") view.innerHTML = oppPage(id);
  else view.innerHTML = "<p>Page not found.</p>";

  window.scrollTo(0, 0);
  revealCards(view);
  afterPageShown(page, id);
}

// Things that need to run after the HTML is on the page
function afterPageShown(page, id) {
  if (page === "submit") setUpSubmitForm();
  if (page === "board") setUpDragAndDrop();
  if (page === "dashboard") animateDashboard();
  if (page === "settings") setUpSettings();
  if (page === "opp") setUpOppPage(id);
  if (page === "all") setUpFilters();
}

// =================================================
// SUBMIT A REQUEST (the Digital Front Door)
// =================================================
function submitPage() {
  return '<header class="page-head reveal"><h1>Submit a request</h1>' +
    '<p class="muted">Tell the AI Foundry about a manual, spreadsheet-heavy or repetitive process. It takes about three minutes.</p></header>' +
    '<form id="requestForm" class="card form reveal" novalidate>' +
    field("title", "Short title", '<input id="title" maxlength="120" placeholder="e.g. Replace the room bookings spreadsheet">') +
    field("description", "What is the problem?", '<textarea id="description" rows="5" placeholder="What happens now, who does it, and why is it painful?"></textarea>') +
    '<div class="two">' +
    field("area", "Business area", '<select id="area"><option value="">Choose…</option>' + BUSINESS_AREAS.map(function (a) { return "<option" + (currentUser.area === a ? " selected" : "") + ">" + a + "</option>"; }).join("") + "</select>") +
    field("hours", "Hours spent per month (guess)", '<input id="hours" type="number" min="0" placeholder="e.g. 20">') +
    "</div>" +
    field("category", "Category", '<select id="category"><option value="">Let the Foundry decide</option>' + CATEGORIES.map(function (c) { return "<option>" + c + "</option>"; }).join("") + '</select><div id="suggestion" class="suggestion" hidden></div>') +
    field("personalData", "Does it use personal data?", '<div class="pills" id="personalData">' +
      ["No personal data", "Internal only", "Includes personal data"].map(function (p) {
        return '<label class="pill"><input type="radio" name="pd" value="' + p + '"><span>' + p + "</span></label>";
      }).join("") + "</div>") +
    '<p class="hint">Please don\'t paste any real personal data into this form.</p>' +
    '<div class="form-end"><button class="btn primary" type="submit">Submit request <span class="arrow">→</span></button></div>' +
    "</form>";
}

function field(id, label, input) {
  return '<div class="field" id="field-' + id + '"><label for="' + id + '">' + label + "</label>" + input + '<p class="error" id="err-' + id + '"></p></div>';
}

function setUpSubmitForm() {
  const form = $("requestForm");

  // live category suggestion while typing
  form.addEventListener("input", function (e) {
    const s = suggestCategory($("title").value + " " + $("description").value);
    const box = $("suggestion");
    if (s.category && !$("category").value) {
      box.hidden = false;
      box.innerHTML = "✨ Suggested: <b>" + s.category + "</b> (from the words <i>" + s.words.join(", ") + "</i>)";
    } else {
      box.hidden = true;
    }
    // clear the error on the field being typed in
    const f = e.target.closest(".field");
    if (f) { f.classList.remove("bad"); f.querySelector(".error").textContent = ""; }
  });
  form.addEventListener("change", function (e) {
    const f = e.target.closest(".field");
    if (f) { f.classList.remove("bad"); f.querySelector(".error").textContent = ""; }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const picked = form.querySelector('input[name="pd"]:checked');
    const data = {
      title: $("title").value,
      description: $("description").value,
      area: $("area").value,
      hours: $("hours").value,
      category: $("category").value,
      personalData: picked ? picked.value : ""
    };

    const errors = checkRequestForm(data);
    document.querySelectorAll(".field").forEach(function (f) { f.classList.remove("bad"); });
    for (const key in errors) {
      $("field-" + key).classList.add("bad");
      $("err-" + key).textContent = errors[key];
    }
    if (Object.keys(errors).length > 0) {
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      return;
    }

    const suggestion = suggestCategory(data.title + " " + data.description);
    const id = db.nextId++;
    const opp = {
      id: id,
      ref: "AIF-" + String(id).padStart(4, "0"),
      title: data.title.trim(),
      description: data.description.trim(),
      area: data.area,
      category: data.category || suggestion.category || "Manual administration",
      stage: "Submitted",
      requester: currentUser.id,
      engineer: null,
      scores: null,
      hoursPerMonth: data.hours === "" ? null : Number(data.hours),
      personalData: data.personalData,
      created: today()
    };
    db.opportunities.push(opp);
    addHistory(opp, "Submitted through the Digital Front Door");
    saveData();
    confetti();

    $("view").innerHTML =
      '<div class="card success reveal" data-tilt="6">' +
      '<div class="tick">✓</div>' +
      "<h1>Request " + opp.ref + " submitted!</h1>" +
      "<p>The Digital Project Manager will score it against the Foundry's five criteria. You can follow it under My requests.</p>" +
      '<p class="muted">Category: <b>' + escapeHtml(opp.category) + "</b></p>" +
      '<div class="row center"><a class="btn primary" href="#opp-' + opp.id + '">View request</a>' +
      '<button class="btn" onclick="showPage()">Submit another</button></div></div>';
  });
}

// =================================================
// LIST PAGES (my requests, triage, backlog)
// =================================================
function listPage(title, intro, list, withFilters) {
  const isRequester = currentUser.role === "requester";
  list = list.slice().sort(function (a, b) { return (priorityOf(b) || -1) - (priorityOf(a) || -1) || b.id - a.id; });

  let html = '<header class="page-head reveal"><div><h1>' + title + '</h1><p class="muted">' + intro + "</p></div>" +
    (isRequester ? '<a class="btn primary" href="#submit">+ New request</a>' : "") + "</header>";

  if (withFilters) {
    html += '<div class="filters reveal"><input id="search" type="search" placeholder="Search…" aria-label="Search">' +
      '<select id="stageFilter" aria-label="Stage"><option value="">All stages</option>' + STAGES.concat(["Rejected"]).map(function (s) { return "<option>" + s + "</option>"; }).join("") + "</select>" +
      '<select id="areaFilter" aria-label="Business area"><option value="">All areas</option>' + BUSINESS_AREAS.map(function (a) { return "<option>" + a + "</option>"; }).join("") + "</select></div>";
  }

  if (list.length === 0) {
    return html + '<div class="card empty reveal"><div class="empty-icon">✦</div><p>Nothing here yet.</p>' +
      (isRequester ? '<a class="btn primary" href="#submit">Submit your first request</a>' : "") + "</div>";
  }

  html += '<div class="opp-list">';
  list.forEach(function (o) {
    html += '<a class="opp-row card reveal" data-tilt="4" href="#opp-' + o.id + '" data-stage="' + o.stage + '" data-area="' + o.area + '" data-text="' + escapeHtml((o.ref + " " + o.title).toLowerCase()) + '">' +
      '<span class="ref">' + o.ref + "</span>" +
      '<span class="opp-main"><strong>' + escapeHtml(o.title) + "</strong><small>" + escapeHtml(o.area) + " · " + escapeHtml(o.category) + " · " + niceDate(o.created) + "</small></span>" +
      (isRequester ? "" : priorityBadge(o)) +
      stageBadge(o.stage) +
      (isRequester ? "" : '<span class="who">' + (o.engineer ? '<span class="avatar tiny">' + initials(userName(o.engineer)) + "</span>" : '<span class="muted">—</span>') + "</span>") +
      "</a>";
  });
  return html + "</div>";
}

function setUpFilters() {
  function apply() {
    const text = $("search").value.toLowerCase();
    const stage = $("stageFilter").value;
    const area = $("areaFilter").value;
    document.querySelectorAll(".opp-row").forEach(function (row) {
      const show = row.dataset.text.includes(text) && (!stage || row.dataset.stage === stage) && (!area || row.dataset.area === area);
      row.hidden = !show;
    });
  }
  ["search", "stageFilter", "areaFilter"].forEach(function (id) { $(id).addEventListener("input", apply); });
}

// =================================================
// OPPORTUNITY DETAIL PAGE
// =================================================
function oppPage(id) {
  const o = findOpp(id);
  if (!o || !visibleOpportunities(currentUser, [o]).length) return '<div class="card">Opportunity not found.</div>';
  const staff = currentUser.role !== "requester";
  const role = currentUser.role;

  let html = '<a class="back" href="javascript:history.back()">← Back</a>' +
    '<header class="page-head reveal"><div><div class="row"><span class="ref">' + o.ref + "</span>" + stageBadge(o.stage) + (staff ? priorityBadge(o) : "") + "</div>" +
    "<h1>" + escapeHtml(o.title) + "</h1></div></header>";

  html += '<div class="card reveal">' + stepper(o.stage) + "</div>";
  html += '<div class="detail">';

  // left column
  html += '<div class="col">';
  html += '<div class="card reveal"><h2>Request</h2><p>' + escapeHtml(o.description) + "</p><dl>" +
    "<dt>Business area</dt><dd>" + escapeHtml(o.area) + "</dd>" +
    "<dt>Category</dt><dd>" + escapeHtml(o.category) + "</dd>" +
    "<dt>Hours per month</dt><dd>" + (o.hoursPerMonth == null ? "—" : o.hoursPerMonth) + "</dd>" +
    "<dt>Personal data</dt><dd>" + escapeHtml(o.personalData) + "</dd>" +
    "<dt>Requested by</dt><dd>" + userName(o.requester) + " on " + niceDate(o.created) + "</dd>" +
    (staff ? "<dt>Engineer</dt><dd>" + (o.engineer ? userName(o.engineer) : "Not assigned") + "</dd>" : "") +
    "</dl></div>";

  if (role === "dpm" && ["Submitted", "Triage", "Backlog"].includes(o.stage)) html += triageCard(o);
  if (staff) html += benefitsCard(o);
  html += "</div>";

  // right column
  html += '<div class="col">';
  const moves = nextStages(currentUser, o);
  if (role === "dpm" && (o.stage === "Submitted" || o.stage === "Triage")) moves.push("Rejected");
  if (role === "dpm" && o.stage === "Rejected") moves.push("Triage");
  if (moves.length) {
    html += '<div class="card reveal"><h2>Move this opportunity</h2>' +
      '<label for="moveNote">Note (needed if you reject)</label><input id="moveNote" placeholder="Optional note for the history">' +
      '<div class="row wrap" id="moveButtons">' + moves.map(function (s) {
        const back = STAGES.indexOf(s) >= 0 && STAGES.indexOf(s) < STAGES.indexOf(o.stage);
        const label = s === "Rejected" ? "Reject" : (o.stage === "Triage" && s === "Backlog") ? "Accept to backlog" : (back ? "Back to " : "Move to ") + s;
        return '<button class="btn ' + (s === "Rejected" ? "danger" : back ? "" : "primary") + '" data-move="' + s + '">' + label + "</button>";
      }).join("") + "</div></div>";
  }
  if (role === "dpm") {
    html += '<div class="card reveal"><h2>Assign an engineer</h2><select id="assign"><option value="">Not assigned</option>' +
      USERS.filter(function (u) { return u.role === "engineer"; }).map(function (u) {
        return '<option value="' + u.id + '"' + (o.engineer === u.id ? " selected" : "") + ">" + u.name + "</option>";
      }).join("") + "</select></div>";
  }
  html += '<div class="card reveal"><h2>History</h2><ul class="timeline">' +
    db.history.filter(function (h) { return h.oppId === o.id; }).slice().reverse().map(function (h) {
      return "<li><small>" + niceDate(h.date) + " · " + userName(h.user) + "</small><span>" + escapeHtml(h.text) + "</span></li>";
    }).join("") + "</ul></div>";
  html += "</div></div>";
  return html;
}

function stepper(stage) {
  if (stage === "Rejected") return '<p class="rejected">This request was not taken forward. See the history for the reason.</p>';
  const now = STAGES.indexOf(stage);
  return '<ol class="stepper">' + STAGES.map(function (s, i) {
    const state = i < now ? "done" : i === now ? "now" : "";
    return '<li class="' + state + '" style="--i:' + i + '"><span class="dot">' + (i < now ? "✓" : i + 1) + "</span><span>" + s + "</span></li>";
  }).join("") + "</ol>";
}

function triageCard(o) {
  const scores = o.scores || { strategic: 3, benefit: 3, complexity: 3, resource: 3, speed: 3 };
  return '<div class="card reveal"><div class="row between"><h2>Triage scoring</h2><div class="score-ring" id="scoreRing"><span id="liveScore">0</span></div></div>' +
    '<p class="muted small">Score 1 (low) to 5 (high). Complexity and resources lower the priority when they are high.</p>' +
    CRITERIA.map(function (c) {
      return '<div class="slider"><label for="s-' + c.key + '"><span>' + c.label + ' <small class="muted">' + db.weights[c.key] + '%</small></span><b id="v-' + c.key + '">' + scores[c.key] + "</b></label>" +
        '<input type="range" min="1" max="5" step="1" id="s-' + c.key + '" value="' + scores[c.key] + '"></div>';
    }).join("") +
    '<button class="btn primary" id="saveScores">Save scores</button></div>';
}

function benefitsCard(o) {
  const list = db.benefits.filter(function (b) { return b.oppId === o.id; });
  const sums = addUpBenefits(list).total;
  const canAdd = (currentUser.role === "dpm" || o.engineer === currentUser.id) && ["Discovery", "In delivery", "Live", "Closed"].includes(o.stage);
  let html = '<div class="card reveal"><div class="row between"><h2>Benefits</h2>' + (canAdd ? '<button class="btn small" id="showBenefitForm">+ Record a benefit</button>' : "") + "</div>" +
    '<p class="muted small">Discover, Deliver, Measure: record benefits as you find them. Estimated first, realised once measured.</p>';
  if (list.length) {
    html += '<div class="mini-stats"><span><b>' + num(sums.hoursRealised) + "</b> hrs/yr realised</span><span><b>" + num(sums.hoursEstimated) + "</b> hrs/yr estimated</span><span><b>" + money(sums.poundsRealised + sums.poundsEstimated) + "</b> per year</span></div>";
  }
  html += '<form id="benefitForm" class="benefit-form" hidden novalidate><div class="two">' +
    '<div><label for="bType">Type</label><select id="bType">' + BENEFIT_TYPES.map(function (t) { return "<option>" + t + "</option>"; }).join("") + "</select></div>" +
    '<div><label for="bKind">Estimated or realised?</label><select id="bKind"><option>Estimated</option><option>Realised</option></select></div></div>' +
    '<label for="bDesc">What is the benefit?</label><input id="bDesc">' +
    '<div class="two"><div><label for="bHours">Hours saved per year</label><input id="bHours" type="number" min="0" value="0"></div>' +
    '<div><label for="bPounds">£ saved per year</label><input id="bPounds" type="number" min="0" value="0"></div></div>' +
    '<p class="error" id="bError"></p><button class="btn primary" type="submit">Save benefit</button></form>';
  if (list.length === 0) html += '<p class="muted">No benefits recorded yet.</p>';
  else {
    html += '<table><thead><tr><th>Type</th><th>Benefit</th><th></th><th class="num">Hrs/yr</th><th class="num">£/yr</th></tr></thead><tbody>' +
      list.map(function (b) {
        return "<tr><td>" + b.type + "</td><td>" + escapeHtml(b.description) + '</td><td><span class="tag ' + b.kind.toLowerCase() + '">' + b.kind + '</span></td><td class="num">' + num(b.hours) + '</td><td class="num">' + money(b.pounds) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  return html + "</div>";
}

function setUpOppPage(id) {
  const o = findOpp(id);
  if (!o) return;

  // move buttons
  const moveBox = $("moveButtons");
  if (moveBox) moveBox.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-move]");
    if (!btn) return;
    const to = btn.dataset.move;
    const note = $("moveNote").value.trim();
    if (to === "Rejected" && !note) { showToast("Please add a note saying why it was rejected", "error"); $("moveNote").focus(); return; }
    moveOpp(o, to, note);
  });

  // assign engineer
  if ($("assign")) $("assign").addEventListener("change", function () {
    o.engineer = this.value ? Number(this.value) : null;
    addHistory(o, o.engineer ? "Assigned to " + userName(o.engineer) : "Unassigned");
    saveData();
    showToast(o.engineer ? "Assigned to " + userName(o.engineer) : "Engineer removed");
    showPage();
  });

  // triage sliders: update the score as they move
  if ($("saveScores")) {
    function readSliders() {
      const s = {};
      CRITERIA.forEach(function (c) { s[c.key] = Number($("s-" + c.key).value); $("v-" + c.key).textContent = s[c.key]; });
      return s;
    }
    function updateRing() {
      const p = calculatePriority(readSliders(), db.weights);
      $("liveScore").textContent = p;
      $("scoreRing").style.setProperty("--p", p);
      $("scoreRing").className = "score-ring " + priorityLabel(p).toLowerCase();
    }
    CRITERIA.forEach(function (c) { $("s-" + c.key).addEventListener("input", updateRing); });
    updateRing();
    $("saveScores").addEventListener("click", function () {
      o.scores = readSliders();
      if (o.stage === "Submitted") o.stage = "Triage";
      addHistory(o, "Triage scored: priority " + priorityOf(o));
      saveData();
      showToast("Scores saved. Priority " + priorityOf(o));
      showPage();
    });
  }

  // benefit form
  if ($("showBenefitForm")) $("showBenefitForm").addEventListener("click", function () {
    $("benefitForm").hidden = !$("benefitForm").hidden;
  });
  if ($("benefitForm")) $("benefitForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const desc = $("bDesc").value.trim();
    const hours = Number($("bHours").value);
    const pounds = Number($("bPounds").value);
    if (desc.length < 5) { $("bError").textContent = "Please describe the benefit."; return; }
    if (hours < 0 || pounds < 0 || isNaN(hours) || isNaN(pounds)) { $("bError").textContent = "Numbers must be 0 or more."; return; }
    db.benefits.push({ oppId: o.id, type: $("bType").value, kind: $("bKind").value, hours: hours, pounds: pounds, description: desc, date: today() });
    addHistory(o, $("bKind").value + " " + $("bType").value + " benefit recorded");
    saveData();
    showToast("Benefit added to the rolling total 🎉");
    showPage();
  });
}

function moveOpp(o, to, note) {
  const from = o.stage;
  o.stage = to;
  addHistory(o, "Moved from " + from + " to " + to + (note ? ': "' + note + '"' : ""));
  saveData();
  showToast(o.ref + " moved to " + to);
  showPage();
}

// =================================================
// PIPELINE BOARD (drag and drop)
// =================================================
function boardPage() {
  let html = '<header class="page-head reveal"><div><h1>Pipeline board</h1><p class="muted">' +
    (currentUser.role === "governance" ? "Every opportunity by stage." : "Drag a card to the next column to move it. Only moves your role is allowed to make will work.") +
    "</p></div></header><div class=\"board\">";
  STAGES.forEach(function (stage, i) {
    const cards = db.opportunities.filter(function (o) { return o.stage === stage; })
      .sort(function (a, b) { return (priorityOf(b) || 0) - (priorityOf(a) || 0); });
    html += '<section class="lane reveal" data-stage="' + stage + '" style="--i:' + i + '"><h3>' + stage + '<span class="count">' + cards.length + "</span></h3>";
    cards.forEach(function (o) {
      const draggable = nextStages(currentUser, o).length > 0;
      html += '<a class="tile ' + stageClass(o.stage) + '" href="#opp-' + o.id + '" data-id="' + o.id + '" data-tilt="12" draggable="' + draggable + '">' +
        '<span class="row between"><span class="ref">' + o.ref + "</span>" + priorityBadge(o) + "</span>" +
        "<strong>" + escapeHtml(o.title) + "</strong>" +
        "<small>" + escapeHtml(o.area) + (o.engineer ? " · " + userName(o.engineer) : "") + "</small>" +
        (draggable ? '<span class="grip" aria-hidden="true">⠿</span>' : "") + "</a>";
    });
    if (!cards.length) html += '<p class="lane-empty">Empty</p>';
    html += "</section>";
  });
  return html + "</div>";
}

function setUpDragAndDrop() {
  let dragged = null;

  document.querySelectorAll(".tile[draggable=true]").forEach(function (tile) {
    tile.addEventListener("dragstart", function (e) {
      dragged = findOpp(tile.dataset.id);
      tile.classList.add("dragging");
      tile.style.transform = "";
      e.dataTransfer.setData("text/plain", tile.dataset.id);
      // light up the columns this card is allowed to go to
      const allowed = nextStages(currentUser, dragged);
      document.querySelectorAll(".lane").forEach(function (lane) {
        lane.classList.toggle("can-drop", allowed.includes(lane.dataset.stage));
      });
    });
    tile.addEventListener("dragend", function () {
      tile.classList.remove("dragging");
      document.querySelectorAll(".lane").forEach(function (l) { l.classList.remove("can-drop", "over"); });
    });
  });

  document.querySelectorAll(".lane").forEach(function (lane) {
    lane.addEventListener("dragover", function (e) {
      if (lane.classList.contains("can-drop")) { e.preventDefault(); lane.classList.add("over"); }
    });
    lane.addEventListener("dragleave", function () { lane.classList.remove("over"); });
    lane.addEventListener("drop", function (e) {
      e.preventDefault();
      if (dragged && canMove(currentUser, dragged, lane.dataset.stage)) {
        moveOpp(dragged, lane.dataset.stage, "");
      }
    });
  });
}

// =================================================
// DASHBOARD (for the Finance and Infrastructure Panel)
// =================================================
function dashboardPage() {
  const sums = addUpBenefits(db.benefits);
  const t = sums.total;
  const active = db.opportunities.filter(function (o) { return ["Backlog", "Discovery", "In delivery", "Live"].includes(o.stage); }).length;
  const waiting = db.opportunities.filter(function (o) { return o.stage === "Submitted" || o.stage === "Triage"; }).length;
  const canExport = currentUser.role === "dpm" || currentUser.role === "governance";

  let html = '<header class="page-head reveal"><div><h1>Benefits & pipeline</h1><p class="muted">The rolling benefits total and demand, for the Finance and Infrastructure Panel.</p></div>' +
    (canExport ? '<div class="row"><button class="btn" id="exportOpps">⇩ Pipeline CSV</button><button class="btn" id="exportBenefits">⇩ Benefits CSV</button></div>' : "") + "</header>";

  html += '<div class="kpis">' +
    kpi("k1", "Hours saved per year", t.hoursRealised, "+ " + num(t.hoursEstimated) + " estimated", "◷") +
    kpi("k2", "£ saved per year", t.poundsRealised, "+ " + money(t.poundsEstimated) + " estimated", "£", true) +
    kpi("k3", "Active in pipeline", active, db.opportunities.length + " opportunities in total", "▦") +
    kpi("k4", "Waiting for triage", waiting, "Submitted or in triage", "⚖") + "</div>";

  // Benefits by type: bars drawn with plain HTML and CSS (with an Hours / £ switch)
  html += '<div class="charts"><div class="card reveal wide"><div class="row between wrap"><h2 id="benefitTitle">Hours saved per year, by benefit type</h2>' +
    '<div class="row"><span class="legend"><i class="real"></i>Realised <i class="est"></i>Estimated</span>' +
    '<div class="switch" role="group" aria-label="Measure"><button class="on" data-measure="hours" aria-pressed="true">Hours</button><button data-measure="pounds" aria-pressed="false">£</button></div></div></div>' +
    '<div class="bars" id="benefitBars">' + benefitBars(sums, "hours") + "</div></div>";

  // Pipeline by stage: columns
  const maxStage = Math.max(1, ...STAGES.map(function (s) { return db.opportunities.filter(function (o) { return o.stage === s; }).length; }));
  html += '<div class="card reveal"><h2>Pipeline by stage</h2><div class="columns">';
  STAGES.forEach(function (s, i) {
    const n = db.opportunities.filter(function (o) { return o.stage === s; }).length;
    html += '<div class="column-item"><span class="col-value">' + n + '</span><span class="col-bar" style="--h:' + (n / maxStage * 100) + "%;--i:" + i + '"></span><span class="col-label">' + s + "</span></div>";
  });
  html += "</div></div>";

  // Demand by business area: a donut-style ring list
  const areas = BUSINESS_AREAS.map(function (a) { return [a, db.opportunities.filter(function (o) { return o.area === a; }).length]; })
    .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
  const maxArea = Math.max(1, ...areas.map(function (a) { return a[1]; }));
  html += '<div class="card reveal"><h2>Demand by business area</h2><div class="bars thin">' +
    areas.map(function (a) {
      return '<div class="bar-row"><span class="bar-label">' + a[0] + '</span><div class="bar-track"><span class="bar area" style="--w:' + (a[1] / maxArea * 100) + '%"></span></div><span class="bar-value">' + a[1] + "</span></div>";
    }).join("") + "</div></div>";

  // Benefit table (also helps screen-reader users)
  html += '<div class="card reveal wide"><h2>Benefits table</h2><table><thead><tr><th>Type</th><th class="num">Hrs/yr realised</th><th class="num">Hrs/yr estimated</th><th class="num">£/yr realised</th><th class="num">£/yr estimated</th></tr></thead><tbody>' +
    BENEFIT_TYPES.map(function (b) {
      const x = sums.byType[b];
      return "<tr><td>" + b + '</td><td class="num">' + num(x.hoursRealised) + '</td><td class="num">' + num(x.hoursEstimated) + '</td><td class="num">' + money(x.poundsRealised) + '</td><td class="num">' + money(x.poundsEstimated) + "</td></tr>";
    }).join("") + "</tbody></table></div>";

  return html + "</div>";
}

function benefitBars(sums, measure) {
  const show = measure === "hours" ? num : money;
  const max = Math.max(1, ...BENEFIT_TYPES.map(function (b) { return sums.byType[b][measure + "Realised"] + sums.byType[b][measure + "Estimated"]; }));
  return BENEFIT_TYPES.map(function (b) {
    const r = sums.byType[b][measure + "Realised"], e = sums.byType[b][measure + "Estimated"];
    return '<div class="bar-row"><span class="bar-label">' + b + '</span><div class="bar-track">' +
      '<span class="bar real" style="--w:' + (r / max * 100) + '%" title="Realised: ' + show(r) + '"></span>' +
      '<span class="bar est" style="--w:' + (e / max * 100) + '%" title="Estimated: ' + show(e) + '"></span>' +
      '</div><span class="bar-value">' + show(r + e) + "</span></div>";
  }).join("");
}

function kpi(id, label, value, sub, icon, isMoney) {
  return '<div class="kpi card reveal" data-tilt="10"><span class="kpi-icon">' + icon + "</span><small>" + label + '</small><strong id="' + id + '" data-value="' + value + '" data-money="' + (isMoney ? 1 : 0) + '">0</strong><span class="muted small">' + sub + "</span></div>";
}

function animateDashboard() {
  document.querySelectorAll(".kpi strong").forEach(function (el) {
    countUp(el, Number(el.dataset.value), el.dataset.money === "1" ? money : num);
  });
  // bars grow after the page has drawn
  requestAnimationFrame(function () { document.querySelector(".charts").classList.add("grow"); });

  // Hours / £ switch: redraw the bars, then let them grow again
  document.querySelectorAll(".switch button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const measure = btn.dataset.measure;
      document.querySelectorAll(".switch button").forEach(function (b) {
        b.classList.toggle("on", b === btn);
        b.setAttribute("aria-pressed", b === btn);
      });
      $("benefitTitle").textContent = (measure === "hours" ? "Hours" : "£") + " saved per year, by benefit type";
      const box = $("benefitBars");
      box.innerHTML = benefitBars(addUpBenefits(db.benefits), measure);
      box.querySelectorAll(".bar").forEach(function (bar) { bar.style.width = "0"; });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        box.querySelectorAll(".bar").forEach(function (bar) { bar.style.width = ""; });
      }); });
    });
  });

  function download(name, text) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("Downloaded " + name);
  }
  if ($("exportOpps")) $("exportOpps").addEventListener("click", function () {
    download("ai-foundry-pipeline.csv", makeCsv(db.opportunities.map(function (o) {
      return { ref: o.ref, title: o.title, area: o.area, category: o.category, stage: o.stage, priority: priorityOf(o) === null ? "" : priorityOf(o), engineer: o.engineer ? userName(o.engineer) : "", submitted: o.created };
    })));
  });
  if ($("exportBenefits")) $("exportBenefits").addEventListener("click", function () {
    download("ai-foundry-benefits.csv", makeCsv(db.benefits.map(function (b) {
      const o = findOpp(b.oppId);
      return { ref: o ? o.ref : "", type: b.type, kind: b.kind, hours_per_year: b.hours, pounds_per_year: b.pounds, description: b.description, date: b.date };
    })));
  });
}

// =================================================
// SETTINGS: triage weights
// =================================================
function settingsPage() {
  return '<header class="page-head reveal"><div><h1>Triage weights</h1><p class="muted">How much each criterion counts towards the priority score. Change them and the whole backlog re-ranks.</p></div></header>' +
    '<div class="card reveal narrow">' + CRITERIA.map(function (c) {
      return '<div class="weight"><label for="w-' + c.key + '">' + c.label + (c.lowerIsBetter ? ' <small class="muted">(high = lower priority)</small>' : "") + "</label>" +
        '<input type="range" min="0" max="50" id="w-' + c.key + '" value="' + db.weights[c.key] + '"><b id="wv-' + c.key + '"></b></div>';
    }).join("") + '<div class="form-end"><button class="btn primary" id="saveWeights">Save weights</button></div></div>';
}

function setUpSettings() {
  function show() {
    let total = 0;
    CRITERIA.forEach(function (c) { total += Number($("w-" + c.key).value); });
    CRITERIA.forEach(function (c) { $("wv-" + c.key).textContent = total ? Math.round($("w-" + c.key).value / total * 100) + "%" : "0%"; });
    return total;
  }
  CRITERIA.forEach(function (c) { $("w-" + c.key).addEventListener("input", show); });
  show();
  $("saveWeights").addEventListener("click", function () {
    const total = show();
    if (total === 0) { showToast("At least one weight must be above 0", "error"); return; }
    CRITERIA.forEach(function (c) { db.weights[c.key] = Math.round($("w-" + c.key).value / total * 100); });
    saveData();
    showToast("Weights saved. The backlog has been re-ranked.");
  });
}

// =================================================
// START THE SITE
// =================================================
setUpTilt();
setUpCursorGlow();

(function start() {
  let savedId = null;
  try { savedId = Number(sessionStorage.getItem("aiFoundryUser")); } catch (e) { /* ignore */ }
  const saved = USERS.find(function (u) { return u.id === savedId; });
  if (saved) {
    currentUser = saved;
    $("loginScreen").hidden = true;
    $("appScreen").hidden = false;
    setUpSidebar();
    showPage();
  } else {
    showLogin();
  }
})();
