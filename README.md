# IDCUBE Cloud Access Control - Proposal Builder

React + Vite + Firebase (Auth + Firestore). Creates Quotation, BOM (quantities only) and Final Proposal (items, prices, T&C).

## Run
    npm install
    npm run dev        # http://localhost:5173  (Demo mode - no Firebase needed)
    npm run build      # production build in dist/

## Go live (Firebase)
1. Create a Firebase project; enable Authentication > Google; create Firestore.
2. Copy `.env.example` to `.env` and fill in the keys and the two master emails.
3. Put the same two master emails in `firestore.rules` and publish the rules.
4. `firebase deploy --only hosting` (or any static host) to publish `dist/`.
5. Add your authorised domain under Authentication > Settings.

## Sign-in (federated, Google)
- One field: the user types their email, then Google authenticates it (account picker, saved password/passkey autofill).
- `@idcubesystems.com` emails become IDCUBE sales users automatically.
- Any other email is an external/SI user and is asked for the email of their IDCUBE sales person. Their proposals are visible to that sales person only (IDCUBE master sees all).
- Each new user is stored in Firestore (`users`) and appended to a Google Sheet: create a Sheet, paste `apps-script/Code.gs` into Extensions > Apps Script, deploy as Web app (anyone), and set the URL as `VITE_SHEET_WEBHOOK`.
- Two master users (env): IDCUBE master (all proposals, catalogue, users) and SI master (SI-side proposals and users).
- IDCUBE users are asked for the **SI name**; SI users for the **Customer name**.

## Catalogue
Columns: Sr No, Type, Heading, Sub-Heading, Name, Price, Description, Code. The built-in list comes from `catalogue-template.xlsx` (test prices of 1000).
Item descriptions show in the builder only after an item is selected and never appear in generated documents.

## Sharing
Email and WhatsApp open pre-filled messages containing the share link (no paid API). "Share PDF file" uses the phone's share sheet where supported. Without Firebase, the link embeds the proposal in the URL.
