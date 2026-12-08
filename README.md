# NoQs Scan & Order - Customer-Facing Interface

A responsive, mobile-first customer ordering interface built for the **NoQs Scan & Order** task using semantic HTML5, modern CSS3 (Grid and Flexbox), and vanilla JavaScript.

## Deliverables

- `index.html` - Accessible, semantic HTML5 structure (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<figure>`, `<aside>`, `<footer>`) with ARIA attributes, skip-to-content link, and descriptive `alt` text.
- `styles.css` - Mobile-first stylesheet featuring CSS Grid (`grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))`), Flexbox card alignment, official NoQs branding (`#48128C`), structured breakpoints (`640px`, `768px`, `1024px`), and `prefers-reduced-motion` support.
- `script.js` - Vanilla JavaScript enhancements for live search, category and Veg/Non-Veg filtering, cart quantity controls, INR (`₹`) subtotal and 5% GST calculations, promo code application, Table QR selector modal, and simulated frontend order tracking.

## Key Features Implemented

1. **Semantic Layout (Phase 1)**
   - Clean landmark structure with minimal container nesting, keyboard focus management, and accessible controls.
2. **Responsive CSS Grid (Phase 2)**
   - Product catalog uses `grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))`, scaling smoothly from a 4-column desktop grid down to tablet and single-column mobile views without horizontal overflow.
3. **Flexbox Card Alignment (Phase 3)**
   - Each product card uses `display: flex; flex-direction: column` so dish titles, descriptions, ratings, prep times, INR (`₹`) prices, and **Add to Cart** buttons stay aligned regardless of image aspect ratio or description length.
4. **Interactive Menu & Simulated Order Flow**
   - **Digital Menu**: 32 Veg and Non-Veg dishes across 8 categories (North Indian, South Indian, Pizza, Burgers & Sandwiches, Street Food & Snacks, Starters, Desserts, Beverages) with standard green/red dietary indicators.
   - **Your Cart & Checkout**: Add/remove items, update quantities, apply promo codes (`NOQS20`, `COMBO50`), and view dynamic INR totals.
   - **Track Your Order (Simulated Demo)**: Displays a frontend-simulated 5-stage progress timeline (`Order Placed -> Confirmed -> Preparing -> Ready -> Served`) after checkout.

## How to Run Locally

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser (no build tools or frameworks required).
