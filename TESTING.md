# Test log – 2 Dec 2026 (demo data, Chrome, 375 × 812, 768 × 1024, 915 × 412, 1280 × 800)

## 1. Automatic check of every screen (21 screens)
Welcome, Sign in, Sign up, Forgot password, Set new password, Home, Search (found / lost), Item details, Claim sheet,
Claim sent, Report, Report found, Report lost, Activity (posts / claims), Notifications, Account, Desk queue, Desk review,
Not-found page. Checked: every control has an accessible name, every field has a label, no tap target under 24 px,
every image has alt text, no duplicate ids, one main heading, no sideways scrolling. **Result: all pass** (the not-found page
had no main heading – fixed).

## 2. Task flows and edge cases
| Flow | Cases tested | Result |
|---|---|---|
| Sign up | empty form (button disabled), live email hint, name / email / password errors, double tap, “Check your email”, Send again | Pass (focus now moves to the first wrong field – fixed) |
| Sign in | non-university email error, correct sign-in, session expiry message, Remember me | Pass |
| Forgot / reset password | empty, wrong email, link sent; too short, mismatch, “Passwords match”, changed; expired link | Pass |
| T1 Report lost | empty step errors + summary, place picker, success with possible matches | Pass |
| T2 Report found | no photo, wrong file type (“Photo didn't upload”, Next disabled), 3 missing fields, future date, hand-in tick, posting, hand-in ticket | Pass (fast input could drop the category – fixed; 24-hour time in review – fixed) |
| T3 Claim | empty / too short, 300-character limit, discard dialog keeps text, Esc closes dialog, offline (send disabled, answer kept), confirm, sending, claim sent, claim twice blocked, returned item blocked, own post blocked, missing item | Pass (wrong Wi-Fi icon on “already claimed” – fixed) |
| T4 Desk | queue, ask for detail → student answers → desk sees it, approve (stamp, code), hand over (tear), reject with reason, Done tab, “All caught up” | Pass |
| Activity | close a lost report → Undo restores it; collected claim shows torn ticket | Pass |
| Notifications | grouped Today / Earlier, open marks read, Mark all as read | Pass |
| Errors | `?fail=1` on Home, Search, Activity, Notifications → plain-language error + Try again | Pass (campus map said “Nothing waiting” on failure – fixed) |
| Access | student opening /desk → Home; signed-out opening /home → Welcome; unknown link → not-found page | Pass |
| Demo data | Lost items tab was empty – 3 lost reports added | Fixed |

## 3. Responsive, keyboard, motion
- Phone portrait, phone landscape (stays the mobile layout), tablet, laptop: no sideways scrolling, layouts as designed.
- Keyboard: visible 2 px focus ring; focus trapped inside open sheets / dialogs (40 Tab presses); Esc closes; focus returns.
- Reduced motion: every looping or 3D animation is switched off by `prefers-reduced-motion`; final states still shown.
- Contrast: every text pair ≥ 4.5 : 1 (lowest 4.64 : 1, grey tab label over the navy ticket behind the glass tab bar).
