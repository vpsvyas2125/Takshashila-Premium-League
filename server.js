const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data", "auctions.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readAuctions() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return []; }
}
function saveAuctions(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}
function cleanExpired(items) {
  const now = Date.now();
  return items.map(item => {
    if (item.status === "live" && new Date(item.endsAt).getTime() <= now) {
      return { ...item, status: "ended" };
    }
    return item;
  });
}
function getAuctions() {
  const items = cleanExpired(readAuctions());
  saveAuctions(items);
  return items;
}

app.get("/api/health", (req, res) => res.json({ ok: true, app: "TPL Auction API" }));
app.get("/api/auctions", (req, res) => res.json(getAuctions()));

app.post("/api/auctions/:id/bid", (req, res) => {
  const { bidder, amount } = req.body || {};
  const items = getAuctions();
  const item = items.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Auction not found." });
  if (item.status !== "live" || new Date(item.endsAt).getTime() <= Date.now()) {
    return res.status(400).json({ error: "This auction has ended." });
  }
  const bid = Number(amount);
  if (!Number.isFinite(bid) || bid < item.highestBid + item.minIncrement) {
    return res.status(400).json({ error: `Your bid must be at least ₹${(item.highestBid + item.minIncrement).toLocaleString("en-IN")}.` });
  }
  const name = String(bidder || "Guest bidder").trim().slice(0, 32) || "Guest bidder";
  item.highestBid = bid;
  item.highestBidder = name;
  item.bids.unshift({ bidder: name, amount: bid, at: new Date().toISOString() });
  item.bids = item.bids.slice(0, 30);
  saveAuctions(items);
  res.json({ success: true, auction: item });
});

app.post("/api/auctions/:id/watch", (req, res) => {
  const items = getAuctions();
  const item = items.find(x => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Auction not found." });
  item.watchers = Math.max(0, (item.watchers || 0) + (req.body?.watch ? 1 : -1));
  saveAuctions(items);
  res.json({ watchers: item.watchers });
});

// SPA fallback
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`\n🏏 TPL Auction is running at http://localhost:${PORT}\n`));
