const grid = document.getElementById("auctionGrid");
const filters = document.getElementById("filters");
const searchInput = document.getElementById("searchInput");
const modal = document.getElementById("bidModal");
const toast = document.getElementById("toast");
let auctions = [];
let activeFilter = "All";
let selectedAuction = null;
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const icons = {bat:"🏏",kit:"🎒",helmet:"🪖",gloves:"🥊",pads:"🦵",bag:"🎒"};

function showToast(message) {
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(()=>toast.classList.remove("show"),2800);
}
function remaining(end) {
  const ms = Math.max(0, new Date(end).getTime() - Date.now());
  const d = Math.floor(ms/86400000), h = Math.floor(ms%86400000/3600000), m = Math.floor(ms%3600000/60000), s = Math.floor(ms%60000/1000);
  return {ms, text: d ? `${d}d ${h}h ${m}m` : `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`};
}
function updateStats() {
  document.getElementById("statLots").textContent = String(auctions.length).padStart(2,"0");
  document.getElementById("statBids").textContent = String(auctions.reduce((n,a)=>n+(a.bids?.length||0),0)).padStart(2,"0");
  document.getElementById("statWatchers").textContent = auctions.reduce((n,a)=>n+(a.watchers||0),0).toLocaleString("en-IN");
  document.getElementById("lotsCount").textContent = `${auctions.filter(a=>a.status==="live").length} LOTS AVAILABLE`;
}
function render() {
  const q = searchInput.value.trim().toLowerCase();
  const shown = auctions.filter(a => (activeFilter==="All" || a.category===activeFilter) && `${a.name} ${a.category} ${a.description}`.toLowerCase().includes(q));
  if (!shown.length) { grid.innerHTML = `<div class="empty-state">No equipment found. Try another search or category.</div>`; return; }
  grid.innerHTML = shown.map(a => {
    const time = remaining(a.endsAt);
    const ended = a.status !== "live" || time.ms <= 0;
    return `<article class="auction-card">
      <div class="product-visual"><span class="product-tag">${a.tag}</span><button class="watch-btn" data-watch="${a.id}" title="Watch this lot">♡</button><div class="product-emoji">${icons[a.image]||"🏏"}</div></div>
      <div class="product-info"><div class="product-meta"><span>${a.category.toUpperCase()}</span><span>${a.condition.toUpperCase()}</span></div>
      <h3>${a.name}</h3><p class="product-desc">${a.description}</p>
      <div class="bid-strip"><div><small>HIGHEST BID</small><strong>${money(a.highestBid)}</strong></div><div class="bidder">LEADING BIDDER<b>${escapeHTML(a.highestBidder||"No bids yet")}</b></div></div>
      <div class="card-bottom"><div class="countdown"><small>${ended?"AUCTION STATUS":"TIME REMAINING"}</small>${ended?'<span class="ended-badge">Auction ended</span>':`<span class="timer" data-end="${a.endsAt}">${time.text}</span>`}</div>
      <button class="bid-btn" data-bid="${a.id}" ${ended?"disabled":""}>${ended?"Closed":"Place a bid ↗"}</button></div></div></article>`;
  }).join("");
  updateStats();
}
function escapeHTML(str) { return String(str).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
async function loadAuctions() {
  try {
    const res = await fetch("/api/auctions"); if(!res.ok) throw new Error("Could not load auctions");
    auctions = await res.json(); render();
  } catch(e) { grid.innerHTML = `<div class="empty-state">Unable to connect to the TPL auction server. Start the Node.js server and refresh.</div>`; }
}
filters.addEventListener("click", e => {
  const btn = e.target.closest("[data-filter]"); if(!btn) return;
  activeFilter = btn.dataset.filter;
  filters.querySelectorAll(".filter").forEach(b=>b.classList.toggle("active",b===btn)); render();
});
searchInput.addEventListener("input", render);
grid.addEventListener("click", async e => {
  const bidBtn = e.target.closest("[data-bid]");
  const watchBtn = e.target.closest("[data-watch]");
  if(bidBtn) openBid(bidBtn.dataset.bid);
  if(watchBtn) {
    const id = watchBtn.dataset.watch; const a = auctions.find(x=>x.id===id);
    const watching = !watchBtn.classList.contains("watching");
    try {
      const r = await fetch(`/api/auctions/${id}/watch`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({watch:watching})});
      if(!r.ok) throw new Error();
      const data = await r.json(); a.watchers=data.watchers;
      watchBtn.classList.toggle("watching",watching); watchBtn.textContent=watching?"♥":"♡"; updateStats();
      showToast(watching?"Added to your watchlist.":"Removed from your watchlist.");
    } catch { showToast("Could not update watchlist."); }
  }
});
function openBid(id) {
  selectedAuction = auctions.find(a=>a.id===id); if(!selectedAuction) return;
  document.getElementById("modalName").textContent=selectedAuction.name;
  document.getElementById("modalCurrent").textContent=`CURRENT BID ${money(selectedAuction.highestBid)}`;
  document.getElementById("modalThumb").textContent=icons[selectedAuction.image]||"🏏";
  const min=selectedAuction.highestBid+selectedAuction.minIncrement;
  document.getElementById("bidAmount").min=min; document.getElementById("bidAmount").value=min;
  document.getElementById("minBid").textContent=`Minimum next bid: ${money(min)} • Increment: ${money(selectedAuction.minIncrement)}`;
  modal.classList.add("open"); modal.setAttribute("aria-hidden","false");
  setTimeout(()=>document.getElementById("bidderName").focus(),100);
}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
document.getElementById("modalClose").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();searchInput.focus();}});
document.getElementById("bidForm").addEventListener("submit",async e=>{
  e.preventDefault(); if(!selectedAuction)return;
  const bidder=document.getElementById("bidderName").value.trim();
  const amount=Number(document.getElementById("bidAmount").value);
  const button=e.target.querySelector("button[type=submit]"); button.disabled=true;button.textContent="Submitting...";
  try {
    const res=await fetch(`/api/auctions/${selectedAuction.id}/bid`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({bidder,amount})});
    const data=await res.json(); if(!res.ok) throw new Error(data.error||"Bid could not be placed.");
    const idx=auctions.findIndex(a=>a.id===data.auction.id);auctions[idx]=data.auction;
    closeModal();render();showToast(`You're in! ${money(amount)} is now the highest bid.`);
  } catch(err){showToast(err.message);}
  finally{button.disabled=false;button.innerHTML='Place bid <span>↗</span>';}
});
function tickTimers(){
  document.querySelectorAll(".timer[data-end]").forEach(el=>{
    const t=remaining(el.dataset.end);el.textContent=t.text;
    if(t.ms<=0){loadAuctions();}
  });
}
function startLoader(){
  const percent=document.getElementById("loadPercent");let n=8;
  const timer=setInterval(()=>{n=Math.min(100,n+Math.ceil(Math.random()*17));percent.textContent=String(n).padStart(2,"0")+"%";if(n>=100){clearInterval(timer);setTimeout(()=>document.getElementById("loader").classList.add("hide"),350);}},130);
}
startLoader();loadAuctions();setInterval(tickTimers,1000);setInterval(loadAuctions,15000);
