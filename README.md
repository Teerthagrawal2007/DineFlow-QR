# DineFlow QR — Multi-Restaurant Smart QR Table Waiter & SaaS Platform

**DineFlow QR** is a mobile-first digital table-side waiter, kitchen command center, and multi-restaurant SaaS platform (pre-configured with **Darbar & Tandoor**, an Indian kitchen & chai bar).

## Three Dedicated Portals

| Role | Route | Purpose |
| :--- | :--- | :--- |
| **Customer** | `/?r=<slug>&table=T-01` | QR menu browsing, customization (portion, spice, add-ons, Jain/allergy notes), One-Tap Call Waiter, Wi-Fi QR, Arcade games with coupons, UPI/Card/Cash checkout & printable receipt. |
| **Staff & Kitchen** | `/staff?r=<slug>` | Real-time kitchen order board (`Received → Preparing → Ready → Served`), waiter call queue (`Acknowledge / Resolve`), and printable Table QR Code Generator. |
| **Restaurant Owner** | `/owner?r=<slug>` | ₹999/mo DineFlow Pro membership onboarding, Menu Builder (add/delete/Sold Out), service toggles, Wi-Fi/UPI settings, revenue KPIs, and role links. |

## Quick Start (Local)

```bash
npm start
```

- Customer View: `http://localhost:3000/?table=T-01`
- Staff Dashboard: `http://localhost:3000/staff`
- Owner Portal: `http://localhost:3000/owner`

## Deploy on Vercel

This repository includes [vercel.json](vercel.json) and [api/index.js](api/index.js) for zero-config deployment on Vercel.
