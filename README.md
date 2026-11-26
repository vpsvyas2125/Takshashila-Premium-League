# Takshashila Premium League (TPL)

A premium cricket-equipment auction web app built with **HTML, CSS, JavaScript, Node.js and Express**.

## Features
- Animated cricket-equipment loading screen.
- Custom TPL SVG logo and premium dark-green / mint visual identity.
- Responsive dashboard with auction statistics.
- Curated auction lots with category filters and live search.
- Live countdown timers for every auction.
- Bid modal with bidder name, minimum-increment validation and server-side bid validation.
- Highest bidder and bid amount update immediately.
- Watchlist toggle and toast feedback.
- JSON-file persistence — bids remain after server restarts.
- REST API with basic validation.

## Requirements
- Node.js 18+ (recommended)
- VS Code or another code editor

## Run locally
1. Extract the ZIP.
2. Open the `Takshashila-Premium-League-TPL` folder in VS Code.
3. Open the integrated terminal.
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the server:
   ```bash
   npm start
   ```
6. Open **http://localhost:3000** in your browser.

For development with automatic server restart:
```bash
npm run dev
```

## API routes
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server health check |
| GET | `/api/auctions` | List auction lots |
| POST | `/api/auctions/:id/bid` | Place a bid |
| POST | `/api/auctions/:id/watch` | Update watch count |

### Bid request example
```json
{
  "bidder": "Pardhiva V.",
  "amount": 13300
}
```

## Customising auction items
Edit `data/auctions.json`. Each item has an `id`, `name`, `category`, `basePrice`, `highestBid`, `minIncrement`, `endsAt`, `status`, `bids` and `image` field.

The emoji product visuals are intentional demo placeholders. For a production deployment, replace them with licensed product photography and add user accounts, payment processing, audit logs, rate limiting and a database such as MongoDB or PostgreSQL.

## Important
This is a **simulated auction project** for demonstration and academic use. It does not process real payments or represent a legally binding auction. The included seeded auction end dates are demo dates; update `endsAt` values in `data/auctions.json` to test different countdown scenarios.
