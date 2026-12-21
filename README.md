# SoloBiz Manager

SoloBiz Manager is a browser-based order and payment tracker for solopreneurs and small, client-based businesses. It brings customer details, order deadlines, payment progress, and receipts together in one dashboard.

## Features

- Create and edit customer orders with descriptions, due dates, totals, and deposits.
- Reuse customer records and browse the customer directory with order history.
- Track order status, paid amounts, and remaining balances.
- Record additional payments or mark an order fully paid.
- Search orders and filter by status or outstanding balance.
- View, print, or copy a shareable receipt.
- See active order, unpaid balance, and monthly payment summaries.
- Save order and customer data in the current browser using local storage.

## Technology

- Next.js 16 and React 19
- TypeScript
- Tailwind CSS 4
- Base UI and Lucide React
- pnpm

## Project structure

```text
smart-business-management-system/
├── app/
│   ├── globals.css              # Global styles and Tailwind theme
│   ├── layout.tsx               # Root layout, metadata, and analytics
│   └── page.tsx                 # Dashboard entry page
├── components/
│   ├── solo-biz-dashboard.tsx   # Orders, customers, payments, and receipts
│   └── ui/                      # Shared UI components
├── lib/
│   └── utils.ts                 # Shared component utilities
├── public/                      # Icons and static images
├── package.json                 # Dependencies and commands
├── pnpm-lock.yaml               # Locked dependency versions
└── next.config.mjs              # Next.js configuration
```

## Run locally

Install Node.js and pnpm, then run these commands from the repository root:

```bash
pnpm install
pnpm dev
```

Open the local address printed by Next.js. To create and run a production build:

```bash
pnpm build
pnpm start
```

## Data storage

Order and customer data is saved in browser local storage on the current device. The project does not include a server-side database or cross-device synchronization. The dashboard starts with sample records, which can be replaced or edited in the app.

## Screenshots

No screenshots of the running application are included in the repository.
