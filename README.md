# Vendor onboarding checker (Zamp ASA case study, PS-2)

A vendor fills in a registration form with business, GST, bank and signatory details and uploads documents. The process checks everything and ends with **Approved**, **Pending** (waiting on the vendor or on a reviewer) or **Rejected**, with the reasons and an email back to the vendor.

## Open it

- **Live link:** open `index.html` from GitHub Pages. Everything works in any browser on the link 
https://saif-py.github.io/vendor-onboarding/.
- **Locally with Claude Code:** see below.

## How documents are read

| Where the page runs | Who reads uploads |
| --- | --- |
| Inside Claude, signed in | Claude |
| Locally with `node server.js` and Claude Code installed | Your own Claude Code |
| Any other browser (GitHub Pages) | Text recognition in the browser. Nothing leaves the device |

Reading only pulls out numbers and names (PAN, GSTIN, account number, IFSC, CIN). Fixed rules make every approve, pending or reject decision.

## Run with your Claude Code

Needs Node 18 or newer, and Claude Code installed and signed in (the `claude` command works in your terminal).

```
git clone <this repo>
cd <this repo>
node server.js
```

Then open http://localhost:3000. The page shows "Document reading: Claude Code". Each upload is sent to your local Claude Code, which reads the file and returns the details. Files are deleted right after reading.

## Test data

Use "Fill with test vendor" on the form, or press "Run all test vendors" in All submissions. All names, numbers and documents are made up. The GST portal lookup, the ₹1 UPI bank check and the Aadhaar OTP are simulated.
