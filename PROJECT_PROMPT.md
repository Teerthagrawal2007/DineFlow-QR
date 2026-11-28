# Project Prompt: Smart QR Restaurant Waiter & Dining Companion

Build a professional, full-stack web application (**DineFlow QR**) for restaurants that acts as a digital table-side waiter and dining companion when a customer scans a table's QR code.

## Core User Flows & Requirements

1. **QR Code Table Detection & Context**
   - Each table has a unique scannable QR code (e.g., `/?table=T-04`).
   - Scanning the QR opens a mobile-first, fast-loading web app pre-bound to that table number—no app download or mandatory sign-up required.
   - Include a Staff/Admin QR Generator to generate and print QR codes for any table.

2. **Interactive Menu & Custom Food Ordering**
   - Categorized menu (Starters, Mains, Wood-Fired Pizzas, Beverages, Desserts) with dietary tags (Veg, Non-Veg, Vegan, Chef's Special) and search/filter controls.
   - Rich item customization modal: portion size, spice level (Mild, Medium, Spicy, Extra Hot), paid add-ons, and a free-text special instructions box for allergies or cooking preferences (e.g., "no onions", "less oil").
   - Live order status tracker (`Received` -> `Preparing` -> `Ready` -> `Served`) synced in real time with the Kitchen/Waiter dashboard.

3. **One-Tap "Call Waiter" Assistance**
   - Persistent floating "Call Waiter" button available at all times for customers who need menu explanations, water refills, extra cutlery, allergy guidance, or assistance.
   - Quick-reason chips + optional custom note so the waiter knows why the table called before arriving.
   - Real-time alert queue on the Waiter Dashboard with Acknowledge/Resolve actions.

4. **Complimentary Restaurant Wi-Fi Access**
   - Easily accessible Wi-Fi card/modal displaying the restaurant's SSID, password, a one-tap "Copy Password" button, and a scannable `WIFI:` QR code for instant connection while waiting.

5. **Waiting-Time Entertainment & Coupon Rewards**
   - Built-in Arcade tab/drawer so guests stay entertained while food is being prepared:
     - **Spin the Flavor Wheel** (instant percentage or free-item discounts).
     - **Chef's Memory Match** (timed card-matching game).
     - **Foodie Trivia Challenge** (3-question quiz).
   - Winning games unlocks real, redeemable discount coupons (e.g., `10% OFF`, `15% OFF`, `FREE DRINK`) saved to the table's Coupon Wallet and redeemable at checkout.

6. **Multi-Mode Payments (UPI, Credit/Debit Card, Cash)**
   - Transparent bill breakdown (subtotal, coupon discount, taxes, optional tip).
   - **UPI**: Dynamic UPI QR code, copyable UPI ID, and quick-pay app triggers with instant confirmation.
   - **Credit / Debit Card**: Clean card input form with validation and instant receipt generation.
   - **Cash**: "Pay Waiter in Cash" option that notifies the waiter to collect cash at the table.
   - Printable/downloadable digital receipt upon completion.

7. **Waiter & Kitchen Staff Dashboard (`/staff`)**
   - Real-time Server-Sent Events (SSE) feed of incoming orders, payment statuses, and waiter calls.
   - Ability to progress order statuses (`Received` -> `Preparing` -> `Ready` -> `Served`), resolve waiter calls, and print Table QR codes.

## UI/UX & Technical Standards
- **Design**: Modern, warm hospitality aesthetic (high-contrast typography, appetizing food cards, smooth micro-animations, mobile-first bottom navigation & sticky cart bar).
- **Architecture**: Lightweight Node.js backend with REST APIs, SSE real-time updates, and persistent JSON storage.
