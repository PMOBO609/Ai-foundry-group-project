# AI Foundry – Digital Front Door (CW2 prototype)

A working prototype of the LSBU AI Foundry project management interface, built for CSI_6_ICT CW2.

**It is plain HTML, CSS and JavaScript.** There is no server, no database to set up and nothing to install.
Data is saved in the browser (localStorage), and everything in it is **test data only**.

## Try it on your own computer

Double-click `index.html`. That's it.

## Put it online (pick one)

### Option A – GitHub Pages (free, recommended because the brief asks for version control)

1. Create a new **public** repository on GitHub, for example `ai-foundry`.
2. Click **Add file → Upload files** and drag in **everything inside this folder**
   (`index.html`, `tests.html`, `README.md` and the `css` and `js` folders). Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**,
   branch **main**, folder **/ (root)**, then **Save**.
4. Wait 1–2 minutes and refresh. Your link appears at the top:
   `https://YOUR-USERNAME.github.io/ai-foundry/`

### Option B – Netlify Drop (fastest, no account needed to try)

Go to **app.netlify.com/drop** and drag this whole folder onto the page. You get a link straight away.

### If it says something is wrong

| Problem | Fix |
|---|---|
| **404 / page not found** | `index.html` must be at the **top** of the repository, not inside another folder. Open your repo: you should see `index.html` straight away. |
| **Page loads but has no styling** | The `css` and `js` folders didn't upload. Upload them again, keeping the folder names exactly `css` and `js` (lowercase). |
| **GitHub Pages link doesn't appear** | The repository must be **public**, and you must wait a minute or two after saving. |
| **Old version still showing** | Press Ctrl + F5 (Cmd + Shift + R on Mac) to reload without the cache. |

## Test accounts (password `Password1!`)

You can also just click a name on the sign-in page.

| Name | Role in the app |
|---|---|
| Abir Sezan | Requester |
| Fahmeda Akther Ema | Requester |
| Muhtasib Lian | AI Foundry Engineer |
| Sayed Ahmed Mustafa | AI Foundry Engineer |
| Muzahidur Rashid Sadath | Digital Project Manager |
| Mahfuzur Rahman | Governance (Finance & Infrastructure Panel) |

## What each file does

| File | What's in it |
|---|---|
| `index.html` | The page layout: the sign-in screen and the app shell |
| `css/style.css` | All the colours, layout and animations |
| `js/data.js` | Test users, lists (stages, categories…), starting data, saving and loading |
| `js/logic.js` | The rules: priority score, category suggestion, who can move what, adding up benefits, form checks |
| `js/effects.js` | The 3D animated core, card tilt, confetti, counting numbers, popup messages |
| `js/app.js` | Builds each page and handles clicks |
| `tests.html` | Open it to run 20 automated tests (TC-01 to TC-20) |

## Features

- **Digital Front Door:** submit a request, with live category suggestions and form checks
- **Triage:** score the 5 criteria with sliders; the priority ring updates live; accept or reject (rejecting needs a reason)
- **Pipeline board:** drag cards between stages (only moves your role is allowed to make)
- **Benefits:** record estimated and realised benefits in 6 categories; rolling total on the dashboard
- **Dashboard:** animated totals, charts (switch between hours and £), CSV export for the governance panel
- **Triage weights:** change how much each criterion counts; the backlog re-ranks
- **Roles:** requesters only see their own requests and never see the scores
- **Accessibility:** keyboard focus outlines, labels on every input, and all animation turns off if the computer is set to "reduce motion"

## Demo order for the video (about 8 minutes)

1. **Abir** submits a request: show the category suggestion, the form errors, then the confetti.
2. **Muzahidur** scores it in the triage queue, accepts it and assigns Muhtasib.
3. **Muhtasib** drags it to Discovery on the board and records a benefit.
4. **Mahfuzur** shows the dashboard, switches to £, and exports the CSV.
5. **Muzahidur** changes the triage weights and shows the backlog re-rank.
6. Show that **Abir** can't see anyone else's requests or the scores.
7. Open `tests.html` to show 20/20 tests passing.

## Limits of this prototype

- Data is stored in each person's own browser, so two people don't see each other's changes.
  The real service would use a shared database (e.g. SharePoint Lists or PostgreSQL) and university sign-in (Microsoft Entra ID).
- Category suggestion uses keyword matching, not an AI service, so no request text leaves the browser.
