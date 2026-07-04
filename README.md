# DecisionFlow AI Prototype

A polished, fully interactive decision-management dashboard built for the 45-minute business decision challenge.

## Run immediately

Open `DecisionFlow-AI-Prototype.html` (or `index.html`) in a modern browser. The production file is self-contained: React, styles, sample data, and decision logic are bundled inside it. It does not require a backend, login, API key, internet connection, or installation.

## Included workflows

- Earliest-slot booking reserves the first available appointment and updates capacity.
- Pricing questions are answered from a local approved knowledge base.
- VIP recovery and reputation-risk cases are assigned to available staff.
- Duplicate-charge refunds are automated only when payment data is verified and the amount is within the approval limit.
- High refunds, missing payment information, zero appointment capacity, and zero staff capacity stop safely and escalate.
- Filters, live counters, activity logging, Test Mode, duplicate-action prevention, and Reset Demo are functional.

## Source development

```bash
npm install
npm run build
npm test
```

`npm test` uses the installed Chromium executable at `/usr/bin/chromium`. The standalone HTML does not need Node.js.
