const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { DatabaseSync } = require("node:sqlite");
const express = require("express");
const scrypt = promisify(crypto.scrypt);
const app = express();
const PORT = Number(process.env.PORT || 5173);
const HOST = process.env.HOST || "127.0.0.1";
const dbPath = process.env.ECO_DB_PATH || path.join(__dirname, "data", "ecocycle-secure.db");
const production = process.env.NODE_ENV === "production";
const secureCookies = production && process.env.ECO_ALLOW_INSECURE_LOCAL !== "1";
const sessionMs = 8 * 60 * 60 * 1000;
const cookieName = "eco_session";

if (path.resolve(dbPath) === path.join(__dirname, "data", "ecocycle.db")) {
  throw new Error("Legacy database is excluded. Start with a fresh secure database; do not migrate plaintext passwords.");
}
fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true, mode: 0o700 });
const db = new DatabaseSync(dbPath);
try { fs.chmodSync(dbPath, 0o600); } catch {}
db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0 CHECK(points >= 0)
  );
  CREATE TABLE IF NOT EXISTS session (
    token_hash TEXT PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expiresAt INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id),
    item TEXT NOT NULL, points INTEGER NOT NULL CHECK(points > 0), createdAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pickups (
    id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id), address TEXT NOT NULL,
    slot TEXT NOT NULL, deviceDetails TEXT, status TEXT NOT NULL DEFAULT 'Demo scheduled', requestedAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS redeemed (
    userId INTEGER NOT NULL REFERENCES users(id), couponId TEXT NOT NULL, code TEXT NOT NULL,
    PRIMARY KEY(userId, couponId)
  );
  CREATE INDEX IF NOT EXISTS session_expiry ON session(expiresAt);
  CREATE INDEX IF NOT EXISTS history_user ON history(userId, createdAt);
  CREATE INDEX IF NOT EXISTS pickups_user ON pickups(userId, requestedAt);
`);
if (!db.prepare("PRAGMA table_info(users)").all().some(c => c.name === "password_hash")) {
  throw new Error("Incompatible/legacy database. Start with a fresh secure database.");
}
app.disable("x-powered-by");
app.use(express.json({limit:"32kb"}));
app.use((req,res,next) => {
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","same-origin");
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=(self)");
  const url = req.path;
  if (/^\/(?:data|\.git)(?:\/|$)/i.test(url) || /\.(?:db|sqlite3?|env)(?:$|[-.])/i.test(url)) return res.sendStatus(404);
  if (url.startsWith("/api/")) {
    res.setHeader("Cache-Control","no-store");
    if (!["GET","HEAD","OPTIONS"].includes(req.method) && req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.get("host")) return sendError(res,"Cross-origin request denied.",403);
      } catch { return sendError(res,"Invalid origin.",403); }
    }
  }
  next();
});
const sendError = (res,message,status=400) => res.status(status).json({error:message});
const bounded = (value,min,max) => typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
const publicUser = ({id,name,username,email,points}) => ({id,name,username,email,points});
const digest = token => crypto.createHash("sha256").update(token).digest("hex");
const cookies = req => Object.fromEntries((req.headers.cookie || "").split(";").map(p => p.trim().split(/=(.*)/s).slice(0,2)).filter(p => p.length === 2));
function setCookie(res,token) {
  res.cookie(cookieName,token,{httpOnly:true,secure:secureCookies,sameSite:"strict",path:"/",maxAge:sessionMs});
}
function createSession(req,res,userId) {
  const previous = cookies(req)[cookieName];
  if (previous) db.prepare("DELETE FROM session WHERE token_hash=?").run(digest(previous));
  db.prepare("DELETE FROM session WHERE expiresAt <= ?").run(Date.now());
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO session VALUES(?,?,?)").run(digest(token),userId,Date.now()+sessionMs);
  setCookie(res,token);
}
const dummyHash = crypto.randomBytes(64);
const dummySalt = crypto.randomBytes(16);
async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const result = await scrypt(password,salt,64,{N:16384,r:8,p:1});
  return "scrypt$"+salt.toString("hex")+"$"+result.toString("hex");
}
async function validPassword(password,stored) {
  const pieces = typeof stored === "string" ? stored.split("$") : [];
  const valid = pieces.length===3 && pieces[0]==="scrypt" && /^[0-9a-f]{32}$/.test(pieces[1]) && /^[0-9a-f]{128}$/.test(pieces[2]);
  const salt = valid ? Buffer.from(pieces[1],"hex") : dummySalt;
  const expected = valid ? Buffer.from(pieces[2],"hex") : dummyHash;
  const actual = await scrypt(password,salt,64,{N:16384,r:8,p:1});
  return crypto.timingSafeEqual(actual,expected) && valid;
}
function requireAuth(req,res,next) {
  const token = cookies(req)[cookieName];
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return sendError(res,"Please sign in.",401);
  const user = db.prepare("SELECT u.id,u.name,u.username,u.email,u.points FROM session s JOIN users u ON u.id=s.userId WHERE s.token_hash=? AND s.expiresAt>?").get(digest(token),Date.now());
  if (!user) return sendError(res,"Session expired. Please sign in.",401);
  // Legacy clients may still supply an ID. Never use it as authority.
  for (const candidate of [req.query.userId,req.body?.userId]) {
    if(candidate !== undefined && String(candidate)!==String(user.id)) return sendError(res,"Access denied.",403);
  }
  req.user=user; next();
}
const attempts = new Map();
function throttle(req,res,next) {
  const now=Date.now(), key=req.ip;
  for (const [k,v] of attempts) if(v.until<=now) attempts.delete(k);
  const state=attempts.get(key)||{count:0,until:now+15*60*1000};
  if(state.count>=15) { res.setHeader("Retry-After","900"); return sendError(res,"Too many sign-in attempts. Try later.",429); }
  if(attempts.size>=10000 && !attempts.has(key)) return sendError(res,"Try again later.",429);
  state.count++; attempts.set(key,state); next();
}
app.post("/api/auth/signup",throttle,async(req,res,next)=>{
  try {
    const {name,username,email,password}=req.body||{};
    if(!bounded(name,2,100)||!bounded(username,3,40)||!/^[-a-zA-Z0-9_]+$/.test(username.trim())||!bounded(email,3,254)||!/^\S+@\S+\.\S+$/.test(email.trim())||typeof password!=="string"||password.length<12||password.length>256) return sendError(res,"Use a valid email, username and a password of 12–256 characters.");
    const password_hash=await hashPassword(password);
    const info=db.prepare("INSERT INTO users(name,username,email,password_hash) VALUES(?,?,?,?)").run(name.trim(),username.trim().toLowerCase(),email.trim().toLowerCase(),password_hash);
    const user=publicUser(db.prepare("SELECT * FROM users WHERE id=?").get(Number(info.lastInsertRowid)));
    createSession(req,res,user.id);res.status(201).json(user);
  } catch(e) {
    if(String(e.message).includes("UNIQUE constraint")) return sendError(res,"Username or email is already registered.",409);
    next(e);
  }
});
app.post("/api/auth/login",throttle,async(req,res,next)=>{
  try {
    const {email,password}=req.body||{};
    if(!bounded(email,3,254)||typeof password!=="string"||password.length>256||password.length<1) return sendError(res,"Email and password are required.");
    const user=db.prepare("SELECT * FROM users WHERE email=?").get(email.trim().toLowerCase());
    if(!await validPassword(password,user?.password_hash)) return sendError(res,"Invalid email or password.",401);
    createSession(req,res,user.id);res.json(publicUser(user));
  } catch(e) {next(e);}
});
app.get("/api/auth/me",requireAuth,(req,res)=>res.json(req.user));
app.post("/api/auth/logout",(req,res)=>{
  const token=cookies(req)[cookieName];
  if(token) db.prepare("DELETE FROM session WHERE token_hash=?").run(digest(token));
  res.clearCookie(cookieName,{httpOnly:true,secure:secureCookies,sameSite:"strict",path:"/"});
  res.json({success:true});
});
function transaction(fn) {
  db.exec("BEGIN IMMEDIATE");
  try { const result=fn(); db.exec("COMMIT"); return result; } catch(e){db.exec("ROLLBACK");throw e;}
}
const basePoints={"Mobile Phone":50,"Laptop":120,"Battery":30,"TV/Monitor":90,"Printer":60,"Smartwatch":40,"Tablet":70,"Keyboard/Mouse":20,"Speakers":25,"Charger/Cable":15};
const multipliers={working:1,damaged:.7,non_working:.5};
app.get("/api/history",requireAuth,(req,res)=>res.json(db.prepare("SELECT id,item,points,createdAt FROM history WHERE userId=? ORDER BY createdAt DESC,id DESC").all(req.user.id)));
app.post("/api/history",requireAuth,(req,res)=>{
  const {item,condition}=req.body||{};
  if(!Object.hasOwn(basePoints,item)||!Object.hasOwn(multipliers,condition)) return sendError(res,"Choose a supported item and condition.");
  // This is an explicitly self-reported DEMO activity. It does not verify a physical device.
  const points=Math.round(basePoints[item]*multipliers[condition]),createdAt=new Date().toISOString();
  const payload=transaction(()=>{
    const row=db.prepare("INSERT INTO history(userId,item,points,createdAt) VALUES(?,?,?,?)").run(req.user.id,item,points,createdAt);
    db.prepare("UPDATE users SET points=points+? WHERE id=?").run(points,req.user.id);
    return {id:Number(row.lastInsertRowid),item,points,createdAt,balance:db.prepare("SELECT points FROM users WHERE id=?").get(req.user.id).points,demo:true};
  });
  res.status(201).json(payload);
});
const slots=new Set(["8:00 AM - 10:00 AM","10:00 AM - 12:00 PM","12:00 PM - 2:00 PM","4:00 PM - 6:00 PM"]);
app.post("/api/pickup",requireAuth,(req,res)=>{
  const {address,slot,deviceDetails=""}=req.body||{};
  if(!bounded(address,5,250)||!slots.has(slot)||typeof deviceDetails!=="string"||deviceDetails.length>250) return sendError(res,"Enter a valid demo address and time slot.");
  const requestedAt=new Date().toISOString();
  const row=db.prepare("INSERT INTO pickups(userId,address,slot,deviceDetails,requestedAt) VALUES(?,?,?,?,?)").run(req.user.id,address.trim(),slot,deviceDetails.trim(),requestedAt);
  res.status(201).json({success:true,id:Number(row.lastInsertRowid),address:address.trim(),slot,deviceDetails,requestedAt,status:"Demo scheduled",trackingId:"DEMO-"+String(row.lastInsertRowid),message:"Demo request recorded. No collection is booked."});
});
app.get("/api/pickups",requireAuth,(req,res)=>res.json(db.prepare("SELECT id,address,slot,deviceDetails,status,requestedAt FROM pickups WHERE userId=? ORDER BY requestedAt DESC,id DESC").all(req.user.id)));
// Recycling Centers Database
const recyclingCenters = [
  { id: 1, name: "GreenTech Recycling", lat: 28.6139, lng: 77.2090, address: "123 Eco Street, Tech Park, Delhi", status: "Open", rating: 4.8, reviews: 342, workingHours: "9:00 AM - 6:00 PM", services: ["E-Waste", "Plastic", "Metal", "Glass"], icon: "♻️", color: "#2DC653" },
  { id: 2, name: "CleanEarth Center", lat: 28.5244, lng: 77.1855, address: "456 Green Avenue, City Center, Delhi", status: "Open", rating: 4.7, reviews: 289, workingHours: "8:00 AM - 7:00 PM", services: ["E-Waste", "Paper", "Cardboard"], icon: "🌿", color: "#2DC653" },
  { id: 3, name: "EcoHub Facility", lat: 28.5567, lng: 77.2273, address: "789 Nature Lane, South Delhi", status: "Open", rating: 4.9, reviews: 418, workingHours: "10:00 AM - 6:00 PM", services: ["E-Waste", "Batteries", "Metals"], icon: "🌍", color: "#00B4D8" },
  { id: 4, name: "Sustainable Solutions", lat: 28.6292, lng: 77.0639, address: "321 Eco Park, West Delhi", status: "Closed", rating: 4.5, reviews: 156, workingHours: "9:00 AM - 5:00 PM", services: ["E-Waste", "Plastic", "Hazardous"], icon: "♻️", color: "#2DC653" },
  { id: 5, name: "Green Depot", lat: 28.4089, lng: 77.3178, address: "654 Recycle Road, East Delhi", status: "Open", rating: 4.6, reviews: 201, workingHours: "8:30 AM - 6:30 PM", services: ["E-Waste", "Glass", "Composting"], icon: "🌱", color: "#2DC653" },
];

// Coupons Database
const coupons = [
  { id: "amazon10", brand: "Sample Shop A", discount: "10% off", pts: 200, icon: "🛍️", description: "On orders above ₹500", active: true },
  { id: "flipkart150", brand: "Sample Shop B", discount: "₹150 off", pts: 300, icon: "📦", description: "On electronics above ₹1000", active: true },
  { id: "paytm50", brand: "Demo Wallet", discount: "₹50 cash", pts: 150, icon: "💸", description: "Add money to wallet", active: true },
  { id: "swiggy", brand: "Sample Food A", discount: "Free delivery", pts: 100, icon: "🍔", description: "On orders above ₹300", active: true },
  { id: "zomato", brand: "Sample Food B", discount: "₹100 off", pts: 250, icon: "🍕", description: "On orders above ₹500", active: true },
  { id: "bookmyshow", brand: "Sample Cinema", discount: "₹200 off", pts: 400, icon: "🎬", description: "On movie tickets", active: true },
];

// Calculate distance between two coordinates
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}


app.get("/api/centers/nearby",(req,res)=>{
  const lat=Number(req.query.lat??28.6139),lng=Number(req.query.lng??77.2090);
  if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180) return sendError(res,"Invalid coordinates.");
  res.json(recyclingCenters.map(center=>({...center,demo:true,distance:calculateDistance(lat,lng,center.lat,center.lng)})).sort((a,b)=>a.distance-b.distance));
});
app.get("/api/coupons",(req,res)=>res.json(coupons.filter(c=>c.active).map(c=>({...c,description:"Illustrative reward only; not a merchant-issued coupon.",demo:true}))));
app.post("/api/coupons/redeem",requireAuth,(req,res)=>{
  const coupon=coupons.find(c=>c.id===req.body?.couponId&&c.active);
  if(!coupon) return sendError(res,"Demo coupon not found.",404);
  const result=transaction(()=>{
    if(db.prepare("SELECT 1 FROM redeemed WHERE userId=? AND couponId=?").get(req.user.id,coupon.id)) return {error:"Already redeemed."};
    const debit=db.prepare("UPDATE users SET points=points-? WHERE id=? AND points>=?").run(coupon.pts,req.user.id,coupon.pts);
    if(!debit.changes) return {error:"Insufficient points."};
    const code="DEMO-"+crypto.randomBytes(5).toString("hex").toUpperCase();
    db.prepare("INSERT INTO redeemed VALUES(?,?,?)").run(req.user.id,coupon.id,code);
    return {success:true,couponCode:code,coupon,balance:db.prepare("SELECT points FROM users WHERE id=?").get(req.user.id).points,demo:true,message:"Demo reward only. Not valid at a merchant."};
  });
  if(result.error)return sendError(res,result.error,409);
  res.json(result);
});
app.post("/api/centers/save",requireAuth,(req,res)=>{
  const center=recyclingCenters.find(c=>c.id===req.body?.centerId);
  if(!center)return sendError(res,"Demo center not found.",404);
  res.json({success:true,center,demo:true,message:"Sample center selected. Save favorites in this browser only."});
});
app.get("/api/rewards",requireAuth,(req,res)=>{
  const {points}=db.prepare("SELECT points FROM users WHERE id=?").get(req.user.id);
  const redeemedIds=db.prepare("SELECT couponId FROM redeemed WHERE userId=?").all(req.user.id).map(r=>r.couponId);
  res.json({totalPoints:points,availablePoints:points,currentTier:points>=1000?"Platinum":points>=500?"Gold":"Silver",redeemedIds});
});
app.get("/api/ping",(req,res)=>res.json({status:"ok",demo:true}));
app.use("/api",(req,res)=>sendError(res,"API route not found.",404));
async function startServer(){
  if(!production){
    const {createServer}=await import("vite");
    const vite=await createServer({server:{middlewareMode:true,fs:{strict:true,deny:[".env",".env.*","*.{crt,pem}","**/.git/**","**/data/**","**/*.db","**/*.db-*"]}}});
    app.use(vite.middlewares);
  } else {
    const distPath=path.resolve(__dirname,"dist");
    app.use(express.static(distPath));
    app.get("*",(req,res)=>res.sendFile(path.join(distPath,"index.html")));
  }
  app.use((error,req,res,next)=>{if(res.headersSent)return next(error);res.status(error.status===400?400:500).json({error:error.status===400?"Invalid request.":"Server error."});});
  app.listen(PORT,HOST,()=>console.log(`EcoCycle DEMO listening on http://${HOST}:${PORT}`));
}
startServer().catch(e=>{console.error("Startup failed:",e.message);process.exit(1);});
