# Vetted: vendor onboarding checker

Zamp AI Solutions Analyst case study, PS-2 (vendor onboarding). Built by Saif Siddiqui.

**Live tool:** https://saif-py.github.io/vendor-onboarding/#queue

Opens in any browser, no sign-in needed. Use the tabs at the top to move between Register vendor, Review queue, All submissions and How checks work.

## The problem

Before a company can pay a new vendor, someone has to check that the vendor is real: company details, tax registration, bank account and documents. Today that is manual and slow. Vendors send incomplete forms or the wrong documents, names don't match across documents, and the only record is someone's inbox. One bad vendor can mean payment fraud or a compliance problem.

## What it does

A vendor submission goes in. The process runs every check, shows each step live, and ends with one of three statuses, with the reasons and an email back to the vendor:

| Status | When |
| --- | --- |
| Approved | Complete, every must-pass check passed, risk score below 30 |
| Pending, waiting on vendor | 3 or more fields or 2 or more documents missing, a wrong or unreadable document, a typed PAN, GSTIN or account number doesn't match its document, the PAN inside the GSTIN differs, or the bank check was not completed. The vendor gets a list of exactly what to fix |
| Pending, waiting on reviewer | 1 or 2 missing items, or risk score 30 to 60. A person approves, rejects or asks for more information, and each choice sends the vendor an email |
| Rejected | Any must-pass check fails, or risk score 61 or more |

## The four screens

1. **Register vendor:** the submission form (business, tax, bank, signatory, documents). PAN, GSTIN and IFSC are checked as you type. A "Fill with test vendor" dropdown loads ready-made test cases.
2. **Live run view:** opens on submit and shows each check as it runs, with what passed, what was flagged and why. It ends with the result, the risk score and the vendor email.
3. **Review queue:** vendors waiting on a person, with Approve, Reject and Ask for info.
4. **All submissions:** the dashboard with every run, its status, risk score, main reason and a link to the full run. This is the audit trail.

## Order of checks

1. **Form completeness:** required fields and documents. The incorporation certificate is needed only for companies.
2. **Read documents:** reads each upload (PDF, JPG or PNG), pulls out the PAN, GSTIN, account number, IFSC and CIN, and compares them with what was typed.
3. **PAN, GSTIN and IFSC format:** including the GSTIN check digit.
4. **PAN inside GSTIN:** characters 3 to 12 of a GSTIN are the PAN, so they must match.
5. **GST portal lookup (simulated):** status (active, cancelled or suspended), registration age, return filing, state code and PAN type.
6. **Bank account check, ₹1 by UPI (simulated):** reverse penny drop. The vendor pays ₹1 from the account, with a QR on desktop and a UPI app button on mobile. The bank returns the account holder's name, which is compared with the business name. The link expires in 10 minutes.
7. **Signatory Aadhaar OTP (simulated):** 3 tries. The name returned is compared with the signatory.
8. **Duplicate check and AI risk review:** a silent check against vendors already onboarded, then the AI review (below), then the final score.

## Rules

**Must-pass checks** (any fail means Rejected)
- PAN in the right format
- GSTIN in the right format with a correct check digit
- IFSC in the right format
- PAN, GSTIN and bank account not already used by an onboarded vendor (the vendor is not told about this check)
- Aadhaar OTP not entered wrong 3 times
- GSTIN not cancelled or suspended

**Risk points** (they add up, capped at 100)

| Flag | Points |
| --- | --- |
| Bank account name less than 50% like the business name | +30 |
| Bank account name 50% to 80% like the business name | +15 |
| Aadhaar name differs from the signatory | +20 |
| GSTIN state differs from the address state | +15 |
| PAN type differs from the business type | +15 |
| A typed number differs from the document, each (also sent back to the vendor to confirm) | +10 |
| Vendor paid the ₹1 from a different account than the one entered | +10 |
| Document number not clearly readable | +10 |
| No GST returns filed in the last 2 periods | +15 |
| GSTIN registered less than 6 months ago | +15 |

For sole proprietors, a bank account in the owner's own name also counts as a match.

## Where AI is used, and where it isn't

Fixed rules make every decision, so each result can be explained. AI is used for two things:

**1. Reading documents**

| Where the page runs | Who reads uploads |
| --- | --- |
| Inside Claude, signed in | Claude |
| Locally with `node server.js` and Claude Code installed and signed in | Your own Claude Code |
| Any other browser (the live link) | Text recognition in the browser. Nothing leaves the device |

Each check shows "read by ..." so it is clear which one ran. If Claude Code does not answer, it falls back to browser reading and says so.

**2. AI risk review**

After the fixed rules, the AI reviews the whole submission and can:
- move each risk weight between half and one and a half times its rule weight. For example, it can lower a bank name flag when it is clearly the same business written differently, or a state mismatch for a normal branch in a neighbouring city.
- add up to 15 points for a pattern no rule covers, such as a free email address for a registered company.

Every change shows its reason. The AI cannot change must-pass checks or the 30 and 61 thresholds, and anything outside its limits is capped in code. AI flags are never put in the vendor email. On the live link, and in batch runs, fixed weights are used.

Inside Claude, Claude can also rewrite the vendor email to be clearer.

## Try it

**Test vendors:** on Register vendor, pick one from "Fill with test vendor", or press "Run all test vendors" in All submissions.

| Group | Cases |
| --- | --- |
| Should be approved | Clean company, proprietor with a business account, proprietor with a personal account, partnership, company with a small flag |
| Missing information | 2 fields missing, 4 fields missing, GST certificate missing, wrong cheque photo |
| Details that do not match | PAN not in GSTIN, bank name unrelated, Aadhaar name and state differ, PAN type differs, typed account differs from the cheque, blurry PAN card |
| Must-pass check fails | Bad PAN, bad GSTIN check digit, bad IFSC, duplicate bank account, OTP wrong 3 times, cancelled GSTIN |
| Risky GST history | New GSTIN with no returns, several red flags |
| Needs judgment (AI review) | Free email with a slightly different bank name, branch in a neighbouring state |
| Fill form only | Nimbus Cloudworks: the form fills in and you upload the real documents |

**Test documents:** the `Vendor_test_documents` pack has a PAN card, GST certificate (PNG and PDF), cancelled cheque and incorporation certificate for Nimbus Cloudworks, plus edge cases: a GST certificate with a different PAN, a blurry PAN card, a cheque with a different account, a cheque in someone else's name, a tea stall bill and a random PDF. All are marked "TEST DOCUMENT NOT VALID".

Tip: press "Clear history" before a fresh run. An approved vendor joins the onboarded list, so running the same vendor again is rejected as a duplicate.

## Run locally with your Claude Code

Needs Node 18 or newer, and Claude Code installed and signed in (the `claude` command works in your terminal).

```
git clone https://github.com/saif-py/vendor-onboarding.git
cd vendor-onboarding
node server.js
```

Open http://localhost:3000. The page shows "Document reading: Claude Code". Uploads and the AI risk review go to your local Claude Code. Uploaded files are deleted right after reading.

## Assumptions

- Vendors are Indian businesses, so PAN, GSTIN and IFSC are the IDs checked.
- The GST portal lookup, the ₹1 UPI bank check and the Aadhaar OTP are simulated with test responses, and the test QR cannot be paid. In production they would run through a licensed verification provider, such as Cashfree's verification APIs, with the vendor's consent. Aadhaar data is never looked up without the holder's OTP.
- For a vendor typed in by hand, the simulated services return a normal answer: GSTIN active and older than 2 years, returns filed, Aadhaar name the same as the signatory. The bank holder name comes from the uploaded cheque.
- All test vendors, numbers and documents are made up.
- Duplicates are checked only against vendors this company has already onboarded.
- History is saved in the browser.

## How it is built

- One web page (`index.html`): the form, the rules engine, the live run view and the dashboard, in plain HTML, CSS and JavaScript.
- `lib/ocr`: Tesseract.js for text recognition in the browser. `lib/pdf`: PDF.js for reading PDFs.
- `server.js`: a small Node server with no extra packages. It serves the page and passes document reading and the AI risk review to the local Claude Code.
- Built with Claude: the process map and rules were planned first, step by step, then built and tested against every test vendor.

## What I would build next

- Replace the simulated GST lookup, bank check and Aadhaar OTP with real verification APIs.
- A vendor-facing link to fix and resubmit, with automatic reminders.
- Shared history in a database instead of the browser, with reviewer logins.
- Track which flags reviewers overrule, to tune the weights over time.
