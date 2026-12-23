import { useState, useEffect } from "react";
import "../src/responsive.css";
import { useResponsive, useResponsivePadding, useResponsiveFont } from "./useResponsive";

// Local Storage Keys
const STORAGE_KEYS = {
  USER: 'ecocycle_user',
  HISTORY: 'ecocycle_history',
  SAVED_CENTERS: 'ecocycle_saved_centers',
  REWARDS: 'ecocycle_rewards',
  SETTINGS: 'ecocycle_settings'
};

let activeAccount = null;
const favoritesKey = () => activeAccount ? STORAGE_KEYS.SAVED_CENTERS+":"+activeAccount : null;

// Data Management Utilities
const DataManager = {
  // User Management
  getUser: () => {
    try {
      const user = localStorage.getItem(STORAGE_KEYS.USER);
      return user ? JSON.parse(user) : null;
    } catch (e) {
      console.error('Error loading user data:', e);
      return null;
    }
  },

  saveUser: (user) => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } catch (e) {
      console.error('Error saving user data:', e);
    }
  },

  // Recycling History
  getHistory: () => {
    try {
      const history = localStorage.getItem(STORAGE_KEYS.HISTORY);
      return history ? JSON.parse(history) : [];
    } catch (e) {
      console.error('Error loading history:', e);
      return [];
    }
  },

  addHistoryItem: (item) => {
    try {
      const history = DataManager.getHistory();
      const newItem = {
        id: Date.now().toString(),
        ...item,
        createdAt: new Date().toISOString(),
        status: 'completed'
      };
      history.unshift(newItem);
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
      return newItem;
    } catch (e) {
      console.error('Error saving history item:', e);
      return null;
    }
  },

  // Saved Centers
  getSavedCenters: () => {
    try {
      const key=favoritesKey();
      if(!key) return [];
      const centers = localStorage.getItem(key);
      return centers ? JSON.parse(centers) : [];
    } catch (e) {
      console.error('Error loading saved centers:', e);
      return [];
    }
  },

  saveCenter: (center) => {
    try {
      const centers = DataManager.getSavedCenters();
      if (!centers.find(c => c.id === center.id)) {
        centers.push(center);
        const key=favoritesKey();
        if(key) localStorage.setItem(key, JSON.stringify(centers));
      }
    } catch (e) {
      console.error('Error saving center:', e);
    }
  },

  removeSavedCenter: (centerId) => {
    try {
      const centers = DataManager.getSavedCenters();
      const filtered = centers.filter(c => c.id !== centerId);
      const key=favoritesKey();
      if(key) localStorage.setItem(key, JSON.stringify(filtered));
    } catch (e) {
      console.error('Error removing saved center:', e);
    }
  },

  // Rewards System
  getRewards: () => {
    try {
      const rewards = localStorage.getItem(STORAGE_KEYS.REWARDS);
      return rewards ? JSON.parse(rewards) : {
        totalPoints: 0,
        redeemedPoints: 0,
        availablePoints: 0,
        level: 'Green Recycler',
        badges: []
      };
    } catch (e) {
      console.error('Error loading rewards:', e);
      return { totalPoints: 0, redeemedPoints: 0, availablePoints: 0, level: 'Green Recycler', badges: [] };
    }
  },

  updateRewards: (points) => {
    try {
      const rewards = DataManager.getRewards();
      rewards.totalPoints += points;
      rewards.availablePoints += points;

      // Level calculation
      if (rewards.totalPoints >= 1000) rewards.level = 'Eco Champion';
      else if (rewards.totalPoints >= 500) rewards.level = 'Green Warrior';
      else if (rewards.totalPoints >= 200) rewards.level = 'Eco Enthusiast';
      else rewards.level = 'Green Recycler';

      localStorage.setItem(STORAGE_KEYS.REWARDS, JSON.stringify(rewards));
      return rewards;
    } catch (e) {
      console.error('Error updating rewards:', e);
      return DataManager.getRewards();
    }
  }
};

// Location Services
const LocationService = {
  getCurrentPosition: () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy
          });
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    });
  },

  calculateDistance: (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
};

// Validation Utilities
const Validators = {
  email: (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  },

  phone: (phone) => {
    const re = /^[6-9]\d{9}$/;
    return re.test(phone.replace(/\s+/g, ''));
  },

  name: (name) => {
    return name.trim().length >= 2;
  },

  address: (address) => {
    return address.trim().length >= 10;
  }
};

const SCREENS = {
  SPLASH: "splash",
  LOGIN: "login",
  REGISTER: "register",
  HOME: "home",
  DISPOSE: "dispose",
  NEARBY: "nearby",
  PICKUP: "pickup",
  REWARDS: "rewards",
  PROFILE: "profile",
  SAVED_CENTERS: "saved_centers",
  HISTORY: "history",
  PHOTO_UPLOAD: "photo_upload",
  SETTINGS: "settings",
};

const COLORS = {
  green: "#2DC653",
  greenDark: "#1A9E3F",
  greenDeep: "#0B5E22",
  bg: "#0B1E2D",
  card: "#0F2535",
  cardHover: "#162D40",
  white: "#FFFFFF",
  offWhite: "#E8F5EA",
  grey: "#7A9BAE",
  amber: "#FFB703",
  red: "#EF233C",
  teal: "#00B4D8",
  success: "#10B981",
  warning: "#F59E0B",
  error: "#EF4444",
};

// Device categories with proper point values
const DEVICE_CATEGORIES = {
  MOBILE: { name: "Mobile Phone", points: 50, icon: "📱" },
  LAPTOP: { name: "Laptop", points: 120, icon: "💻" },
  BATTERY: { name: "Battery", points: 30, icon: "🔋" },
  TV: { name: "TV/Monitor", points: 90, icon: "📺" },
  PRINTER: { name: "Printer", points: 60, icon: "🖨️" },
  SMARTWATCH: { name: "Smartwatch", points: 40, icon: "⌚" },
  TABLET: { name: "Tablet", points: 70, icon: "📱" },
  KEYBOARD: { name: "Keyboard/Mouse", points: 20, icon: "⌨️" },
  SPEAKERS: { name: "Speakers", points: 25, icon: "🔊" },
  CHARGER: { name: "Charger/Cable", points: 15, icon: "🔌" }
};

// Recycling centers data (could be fetched from API)
const RECYCLING_CENTERS = [
  {
    id: "1",
    name: "GreenTech Recycling Center",
    address: "123 Eco Street, Tech Park, Delhi",
    phone: "+91 98765 43210",
    email: "contact@greentech.in",
    lat: 28.7041,
    lng: 77.1025,
    rating: 4.8,
    reviews: 156,
    services: ["E-waste", "Batteries", "Plastic", "Metal"],
    workingHours: "Mon-Sat: 9AM-7PM",
    status: "Open",
    icon: "♻️",
    color: COLORS.green,
    facilities: ["Drop-off", "Pickup", "Data Destruction", "Certification"]
  },
  {
    id: "2",
    name: "EcoCycle Hub",
    address: "456 Green Avenue, Connaught Place, Delhi",
    phone: "+91 87654 32109",
    email: "info@ecocycle.in",
    lat: 28.6315,
    lng: 77.2167,
    rating: 4.6,
    reviews: 89,
    services: ["E-waste", "Plastic", "Paper", "Glass"],
    workingHours: "Mon-Sun: 8AM-8PM",
    status: "Open",
    icon: "♻️",
    color: COLORS.teal,
    facilities: ["Drop-off", "Pickup", "Recycling Education", "Rewards Program"]
  },
  {
    id: "3",
    name: "Digital Waste Solutions",
    address: "789 Tech Boulevard, Gurgaon",
    phone: "+91 76543 21098",
    email: "support@digitalwaste.in",
    lat: 28.4595,
    lng: 77.0266,
    rating: 4.9,
    reviews: 203,
    services: ["E-waste", "Batteries", "Circuit Boards"],
    workingHours: "Mon-Fri: 10AM-6PM",
    status: "Closed",
    icon: "♻️",
    color: COLORS.amber,
    facilities: ["Drop-off", "Data Destruction", "Environmental Impact Report"]
  }
];

// Reward tiers
const REWARD_TIERS = [
  { name: "Green Recycler", minPoints: 0, icon: "🌱" },
  { name: "Eco Enthusiast", minPoints: 200, icon: "🌿" },
  { name: "Green Warrior", minPoints: 500, icon: "🌳" },
  { name: "Eco Champion", minPoints: 1000, icon: "🏆" }
];

const API_BASE = "";

async function fetchJson(url, options = {}) {
  const response = await fetch(API_BASE + url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Server error");
  }
  return data;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  if (hour < 20) return "Good Evening";
  return "Good Night";
}

function SplashScreen({ onNext }) {
  useEffect(() => {
    const t = setTimeout(onNext, 2200);
    return () => clearTimeout(t);
  }, [onNext]);

  return (
    <div style={{
      ...styles.screen,
      background: "linear-gradient(160deg, #0A2E14 0%, #1A5E30 50%, #0B3D1A 100%)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: 20, position: "relative", overflow: "hidden",
    }}>
      {[...Array(4)].map((_, i) => (
        <div key={i} style={{
          position: "absolute",
          borderRadius: "50%",
          border: `1px solid rgba(45,198,83,${0.06 + i * 0.04})`,
          width: 200 + i * 90, height: 200 + i * 90,
          animation: `pulse ${2.5 + i * 0.5}s ease-in-out infinite`,
          animationDelay: `${i * 0.3}s`,
        }} />
      ))}

      <div style={{
        fontSize: 72, animation: "fadeInScale 0.8s ease-out",
        filter: "drop-shadow(0 0 24px rgba(45,198,83,0.5))",
      }}>♻️</div>

      <div style={{
        textAlign: "center", animation: "fadeInUp 0.9s ease-out 0.3s both",
      }}>
        <div style={{ fontSize: 36, fontWeight: 900, color: COLORS.green, fontFamily: "'Georgia', serif", letterSpacing: -1 }}>
          EcoCycle
        </div>
        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", marginTop: 6, letterSpacing: 2, textTransform: "uppercase", fontFamily: "Trebuchet MS" }}>
          Recycle Today, Save Tomorrow · DEMO
        </div>
      </div>

      <div style={{
        marginTop: 40, display: "flex", gap: 6,
        animation: "fadeIn 1s ease-out 1.5s both",
      }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: i === 1 ? 20 : 6, height: 6, borderRadius: 3,
            background: i === 1 ? COLORS.green : "rgba(255,255,255,0.25)",
            transition: "all 0.3s",
          }} />
        ))}
      </div>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [tab, setTab] = useState("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const user = await fetchJson("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password: pass }),
      });
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async () => {
    setError("");
    setLoading(true);
    try {
      const user = await fetchJson("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          password: pass,
        }),
      });
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ...styles.screen, background: "#F0FAF2", display: "flex", flexDirection: "column" }}>
      <div style={{
        background: "linear-gradient(135deg, #1A5E30, #2DC653)",
        height: 200, borderRadius: "0 0 50% 50% / 0 0 40px 40px",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end",
        paddingBottom: 28, gap: 4,
        boxShadow: "0 8px 32px rgba(45,198,83,0.3)",
      }}>
        <div style={{ fontSize: 42 }}>♻️</div>
        <div style={{ color: COLORS.white, fontSize: 22, fontWeight: 800, fontFamily: "Georgia" }}>EcoCycle · Demo</div>
      </div>

      <div style={{ flex: 1, padding: "24px 20px", display: "flex", flexDirection: "column", gap: 16, overflowY: "auto" }}>
        <div style={{ display: "flex", background: "#E0EFE3", borderRadius: 12, padding: 4 }}>
          {['login', 'signup'].map(t => (
            <button key={t} onClick={() => { setTab(t); setError(""); }} style={{
              flex: 1, padding: "10px 0", border: "none", borderRadius: 10, cursor: "pointer",
              background: tab === t ? COLORS.white : "transparent",
              color: tab === t ? COLORS.greenDark : COLORS.grey,
              fontWeight: tab === t ? 700 : 500, fontSize: 15,
              boxShadow: tab === t ? "0 2px 8px rgba(0,0,0,0.1)" : "none",
              transition: "all 0.2s", fontFamily: "Trebuchet MS",
            }}>
              {t === "login" ? "Login" : "Sign Up"}
            </button>
          ))}
        </div>

        {error && (
          <div style={{ color: COLORS.red, fontSize: 13, textAlign: "center", marginBottom: 8 }}>{error}</div>
        )}

        {tab === "login" ? (
          <>
            {['Email', 'Password'].map((ph, i) => (
              <div key={i}>
                <div style={{ fontSize: 12, color: COLORS.grey, marginBottom: 6, fontWeight: 600, letterSpacing: 0.5 }}>{ph.toUpperCase()}</div>
                <input
                  placeholder={ph}
                  aria-label={ph}
                  autoComplete={i === 1 ? "current-password" : "email"}
                  type={i === 1 ? "password" : "email"}
                  value={i === 0 ? email : pass}
                  onChange={e => i === 0 ? setEmail(e.target.value) : setPass(e.target.value)}
                  style={{
                    width: "100%", padding: "13px 16px", border: "1.5px solid #D0E8D5",
                    borderRadius: 12, fontSize: 15, outline: "none", boxSizing: "border-box",
                    background: COLORS.white, color: "#1A202C", fontFamily: "Trebuchet MS",
                    transition: "border-color 0.2s",
                  }}
                />
              </div>
            ))}

            <button onClick={handleLogin} disabled={loading} style={{
              ...styles.btnGreen,
              opacity: loading ? 0.8 : 1,
              marginTop: 4,
            }}>
              {loading ? "Signing in..." : "Login"}
            </button>

            <div style={{textAlign:"center", color:COLORS.grey, fontSize:12}}>Email/password demo. Google sign-in is not connected.</div>

            <div style={{ textAlign: "center", color: COLORS.grey, fontSize: 13, marginTop: 4 }}>
              Don't have an account?{' '}
              <span onClick={() => setTab("signup")} style={{ color: COLORS.greenDark, fontWeight: 700, cursor: "pointer" }}>Sign Up here</span>
            </div>
          </>
        ) : (
          <>
            {["Full Name", "User ID", "Email", "Password"].map((ph, i) => (
              <div key={i}>
                <div style={{ fontSize: 12, color: COLORS.grey, marginBottom: 6, fontWeight: 600, letterSpacing: 0.5 }}>{ph.toUpperCase()}</div>
                <input
                  placeholder={ph}
                  aria-label={ph}
                  autoComplete={ph === "Password" ? "new-password" : ph === "Email" ? "email" : ph === "User ID" ? "username" : "name"}
                  type={ph === "Password" ? "password" : ph === "Email" ? "email" : "text"}
                  value={ph === "Full Name" ? name : ph === "User ID" ? username : ph === "Email" ? email : pass}
                  onChange={e => {
                    if (ph === "Full Name") setName(e.target.value);
                    if (ph === "User ID") setUsername(e.target.value);
                    if (ph === "Email") setEmail(e.target.value);
                    if (ph === "Password") setPass(e.target.value);
                  }}
                  style={{
                    width: "100%", padding: "13px 16px", border: "1.5px solid #D0E8D5",
                    borderRadius: 12, fontSize: 15, outline: "none", boxSizing: "border-box",
                    background: COLORS.white, color: "#1A202C", fontFamily: "Trebuchet MS",
                  }}
                />
              </div>
            ))}

            <button onClick={handleSignup} disabled={loading} style={{
              ...styles.btnGreen,
              opacity: loading ? 0.8 : 1,
              marginTop: 10,
            }}>
              {loading ? "Creating account..." : "Create Account"}
            </button>

            <div style={{ textAlign: "center", color: COLORS.grey, fontSize: 13, marginTop: 4 }}>
              Already have an account?{' '}
              <span onClick={() => setTab("login")} style={{ color: COLORS.greenDark, fontWeight: 700, cursor: "pointer" }}>Login here</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function HomeScreen({ navigate, user }) {
  const [recentActivity, setRecentActivity] = useState([]);
  const [itemsRecycled, setItemsRecycled] = useState(0);

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/history?userId=${user.id}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setRecentActivity(data.slice(0, 3));
            setItemsRecycled(data.length);
          }
        })
        .catch(console.error);
    }
  }, [user]);

  const cards = [
    { icon: "♻️", label: "Dispose E-Waste", screen: SCREENS.DISPOSE, color: COLORS.green, bg: "#0A2E14" },
    { icon: "📍", label: "Nearby Centers",  screen: SCREENS.NEARBY,  color: COLORS.teal,  bg: "#0A2030" },
    { icon: "⤵", label: "Request Pickup",  screen: SCREENS.PICKUP,  color: COLORS.amber, bg: "#2A1A00" },
    { icon: "🎁", label: "Earn Rewards",    screen: SCREENS.REWARDS, color: "#FF6B6B",    bg: "#2A0A10" },
  ];

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column", overflowY: "auto" }}>
      <div style={{
        background: "linear-gradient(135deg, #0A2E14, #1A5E30)",
        padding: "20px 20px 28px",
        borderRadius: "0 0 28px 28px",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <div style={{ color: COLORS.white, fontSize: 20, fontWeight: 800, fontFamily: "Georgia" }}>Welcome, {user?.name || "Recycler"}!</div>
          </div>
          <div style={{ width: 42, height: 42, borderRadius: "50%", background: COLORS.green, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>⊙</div>
        </div>

        <div style={{
          background: "rgba(255,255,255,0.1)", borderRadius: 16, padding: "16px 20px",
          border: "1px solid rgba(45,198,83,0.3)", display: "flex", justifyContent: "space-between", alignItems: "center",
          backdropFilter: "blur(10px)",
        }}>
          <div>
            <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginBottom: 4 }}>♻️ Total Points</div>
            <div style={{ color: COLORS.green, fontSize: 30, fontWeight: 900, fontFamily: "Georgia" }}>{user?.points ?? 0}</div>
            <div style={{ color: COLORS.offWhite, fontSize: 11, marginTop: 2 }}>★ Level: Green Recycler</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12, marginBottom: 4 }}>Items Recycled</div>
            <div style={{ color: COLORS.amber, fontSize: 26, fontWeight: 800 }}>{itemsRecycled}</div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 11 }}>this month</div>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 16px 0" }}>
        <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 700, marginBottom: 14, fontFamily: "Georgia" }}>Quick Actions</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {cards.map((c, i) => (
            <button key={i} onClick={() => navigate(c.screen)} style={{
              background: c.bg, border: `1.5px solid ${c.color}30`,
              borderRadius: 18, padding: "20px 16px", cursor: "pointer",
              display: "flex", flexDirection: "column", gap: 10, textAlign: "left",
              transition: "all 0.2s", boxShadow: `0 4px 16px ${c.color}15`,
            }}>
              <div style={{ fontSize: 30 }}>{c.icon}</div>
              <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{c.label}</div>
              <div style={{ color: c.color, fontSize: 11, fontWeight: 600 }}>Tap to open →</div>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "20px 16px 80px" }}>
        <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 700, marginBottom: 14, fontFamily: "Georgia" }}>Recent Activity</div>
        {recentActivity.length > 0 ? recentActivity.map((a, i) => (
          <div key={i} style={{
            background: COLORS.card, borderRadius: 14, padding: "14px 16px",
            marginBottom: 10, display: "flex", alignItems: "center", gap: 14,
            border: "1px solid rgba(255,255,255,0.05)",
          }}>
            <div style={{ fontSize: 24 }}>📦</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 600 }}>{a.item}</div>
              <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 2 }}>Recycled • {new Date(a.createdAt).toLocaleDateString()}</div>
            </div>
            <div style={{ color: COLORS.green, fontSize: 16, fontWeight: 800 }}>+{a.points}</div>
          </div>
        )) : (
          <div style={{ color: COLORS.grey, fontSize: 13, textAlign: "center", padding: "20px" }}>No recent activity. Start recycling today!</div>
        )}
      </div>
    </div>
  );
}

function DisposeScreen({ navigate, user, onSaveHistory }) {
  const [selected, setSelected] = useState(null);
  const [step, setStep] = useState(1);
  const [photoUploaded, setPhotoUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deviceCondition, setDeviceCondition] = useState('working');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [pickupRequested, setPickupRequested] = useState(false);

  const devices = Object.entries(DEVICE_CATEGORIES).map(([key, device]) => ({
    id: key,
    icon: device.icon,
    label: device.name,
    pts: device.points
  }));

  const handlePhotoUpload = async () => {
    if (selected === null || uploading) return;
    setUploading(true);
    try {
      const device = devices[selected];
      const result = onSaveHistory && await onSaveHistory(device.label, deviceCondition);
      if (!result) throw new Error("Record could not be saved");
      setPhotoUploaded(true);
      alert(`Demo recycling recorded: ${device.label}. +${result.points} demo points. No physical device verification occurred.`);
      navigate(SCREENS.HOME);
    } catch (error) {
      alert("Could not record demo recycling. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handlePickupRequest = () => {
    if (selected === null) return;
    navigate(SCREENS.PICKUP);
  };

  const getDeviceConditionMultiplier = () => {
    const multipliers = { working: 1.0, damaged: 0.7, non_working: 0.5 };
    return multipliers[deviceCondition] || 1.0;
  };

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Dispose E-Waste" subtitle="Select your device" onBack={() => navigate(SCREENS.HOME)} />

      <div style={{ flex: 1, padding: "16px", overflowY: "auto", paddingBottom: 80 }}>
        {step === 1 ? (
          <>
            <div style={{
              background: COLORS.card,
              borderRadius: 16,
              padding: "16px",
              marginBottom: 16,
              border: `1px solid ${COLORS.green}20`
            }}>
              <div style={{ color: COLORS.green, fontSize: 14, fontWeight: 600, marginBottom: 8 }}>
                ♻️ Recycling Guidelines
              </div>
              <div style={{ color: COLORS.grey, fontSize: 12, lineHeight: 1.4 }}>
                • Remove personal data and reset device<br/>
                • Remove batteries if possible<br/>
                • Clean the device before disposal<br/>
                • Higher points for working devices
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              {devices.map((d, i) => (
                <button key={i} onClick={() => setSelected(i)} style={{
                  background: selected === i ? "#0A2E14" : COLORS.card,
                  border: selected === i ? `2px solid ${COLORS.green}` : "1.5px solid rgba(255,255,255,0.07)",
                  borderRadius: 16, padding: "16px 12px", cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  transition: "all 0.2s",
                }}>
                  <div style={{ fontSize: 28 }}>{d.icon}</div>
                  <div style={{ color: COLORS.white, fontSize: 12, fontWeight: 600, textAlign: "center" }}>{d.label}</div>
                  <div style={{ color: COLORS.green, fontSize: 11, fontWeight: 700 }}>+{Math.round(d.pts * getDeviceConditionMultiplier())} pts</div>
                </button>
              ))}
            </div>

            {selected !== null && (
              <div style={{
                background: COLORS.card,
                borderRadius: 16,
                padding: "16px",
                marginBottom: 16
              }}>
                <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
                  📱 Device Details
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ color: COLORS.grey, fontSize: 12, display: "block", marginBottom: 4 }}>
                    Device Condition
                  </label>
                  <select
                    value={deviceCondition}
                    onChange={(e) => setDeviceCondition(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid rgba(255,255,255,0.2)",
                      background: COLORS.bg,
                      color: COLORS.white,
                      fontSize: 14
                    }}
                  >
                    <option value="working">Working - Full points</option>
                    <option value="damaged">Damaged - 70% points</option>
                    <option value="non_working">Non-working - 50% points</option>
                  </select>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ color: COLORS.grey, fontSize: 12, display: "block", marginBottom: 4 }}>
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Brand, model, special features..."
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid rgba(255,255,255,0.2)",
                      background: COLORS.bg,
                      color: COLORS.white,
                      fontSize: 14,
                      minHeight: 60,
                      resize: "vertical"
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: 12 }}>
                  <button
                    onClick={() => setStep(2)}
                    style={{
                      ...styles.btnGreen,
                      flex: 1,
                      padding: "12px",
                      fontSize: 14
                    }}
                  >
                    Record Demo Recycling
                  </button>
                  <button
                    onClick={handlePickupRequest}
                    disabled={pickupRequested}
                    style={{
                      ...styles.btnSecondary,
                      flex: 1,
                      padding: "12px",
                      fontSize: 14,
                      opacity: pickupRequested ? 0.6 : 1
                    }}
                  >
                    🚛 Request Pickup
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            height: "60vh",
            textAlign: "center"
          }}>
            <div style={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: `linear-gradient(135deg, ${COLORS.green}20, ${COLORS.teal}20)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 24,
              border: `2px solid ${COLORS.green}40`
            }}>
              <div style={{ fontSize: 48 }}>📸</div>
            </div>

            <div style={{ color: COLORS.white, fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
              Record Demo Recycling
            </div>

            <div style={{ color: COLORS.grey, fontSize: 14, marginBottom: 24, maxWidth: 300 }}>
              Log a self-reported demo activity for your {selected !== null ? devices[selected].label.toLowerCase() : 'device'}. No photo will be uploaded or verified.
            </div>

            <button
              onClick={handlePhotoUpload}
              disabled={uploading}
              style={{
                ...styles.btnGreen,
                padding: "16px 32px",
                fontSize: 16,
                opacity: uploading ? 0.6 : 1,
                pointerEvents: uploading ? 'none' : 'auto'
              }}
            >
              {uploading ? 'Saving...' : 'Record Demo Activity'}
            </button>

            {photoUploaded && (
              <div style={{
                marginTop: 16,
                padding: "12px 16px",
                background: COLORS.success + '20',
                border: `1px solid ${COLORS.success}`,
                borderRadius: 8,
                color: COLORS.success
              }}>
                ✅ Photo uploaded successfully!
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function NearbyScreen({ navigate }) {
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState(null);
  const [centers, setCenters] = useState([]);

  useEffect(() => {
    loadNearbyCenters();
  }, []);

  const loadNearbyCenters = async () => {
    try {
      setLoading(true);
      setLocationError(null);

      // Try to get user's location
      let lat = 28.6139, lng = 77.2090; // Default to Delhi

      if ("geolocation" in navigator) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve(pos),
              (err) => reject(err)
            );
          });
          lat = position.coords.latitude;
          lng = position.coords.longitude;
          setUserLocation({ lat, lng });
        } catch (err) {
          console.log("Location access denied, using default location");
          setLocationError("Location access unavailable. Showing sample locations.");
        }
      }

      // Fetch centers from API
      const response = await fetch(`/api/centers/nearby?lat=${lat}&lng=${lng}`);
      if (!response.ok) throw new Error("Failed to load centers");

      const data = await response.json();
      setCenters(data);
    } catch (error) {
      console.error("Error loading nearby centers:", error);
      setLocationError("Failed to load centers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openGoogleMaps = () => {
    alert("These are sample locations. Real directions are not enabled in this demo.");
  };

  const formatDistance = (distance) => {
    if (!distance && distance !== 0) return "Distance unknown";
    if (distance < 1) return `${Math.round(distance * 1000)}m`;
    return `${distance.toFixed(1)}km`;
  };

  if (loading) {
    return (
      <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
        <ScreenHeader title="Sample Centers" subtitle="Loading illustrative locations..." onBack={() => navigate(SCREENS.HOME)} />
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16
        }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            border: `3px solid ${COLORS.green}40`,
            borderTop: `3px solid ${COLORS.green}`,
            animation: "spin 1s linear infinite"
          }} />
          <div style={{ color: COLORS.white, fontSize: 16 }}>Finding nearby centers...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader
        title="Sample Centers"
        subtitle="Illustrative locations only — not verified recycling facilities"
        onBack={() => navigate(SCREENS.HOME)}
      />

      {locationError && (
        <div style={{
          margin: "12px 16px",
          padding: "12px 16px",
          background: COLORS.warning + '20',
          border: `1px solid ${COLORS.warning}`,
          borderRadius: 12,
          color: COLORS.warning,
          fontSize: 14
        }}>
          ⚠️ Location access unavailable. Showing sample locations.
          <button
            onClick={loadNearbyCenters}
            style={{
              marginLeft: 8,
              padding: "4px 8px",
              background: COLORS.warning,
              color: COLORS.bg,
              border: "none",
              borderRadius: 6,
              fontSize: 12,
              cursor: "pointer"
            }}
          >
            Retry
          </button>
        </div>
      )}

      <div style={{
        margin: "12px 16px 0", height: 140, borderRadius: 20,
        background: "linear-gradient(135deg, #0D2B14, #1A4A20)",
        border: "1.5px solid rgba(45,198,83,0.2)",
        display: "flex", alignItems: "center", justifyContent: "center",
        flexDirection: "column", gap: 6, position: "relative", overflow: "hidden",
      }}>
        <div style={{ fontSize: 28, filter: "drop-shadow(0 0 12px rgba(45,198,83,0.5))" }}>📍</div>
        <div style={{ color: COLORS.green, fontSize: 14, fontWeight: 600 }}>Live Location Active</div>
        <div style={{ color: COLORS.grey, fontSize: 12 }}>
          {userLocation ? '📍 Your location detected' : '📍 Location services enabled'}
        </div>
      </div>

      <div style={{ flex: 1, padding: "14px 16px", overflowY: "auto", paddingBottom: 80, display: "flex", flexDirection: "column", gap: 12 }}>
        {centers.map((c, i) => (
          <div key={c.id} style={{
            background: COLORS.card, borderRadius: 18, padding: "16px",
            border: "1.5px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "flex-start", gap: 14,
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14, fontSize: 22,
              background: `${c.color}20`, display: "flex", alignItems: "center", justifyContent: "center",
              border: `1.5px solid ${c.color}40`, flexShrink: 0,
            }}>{c.icon}</div>

            <div style={{ flex: 1 }}>
              <div style={{ color: COLORS.white, fontSize: 15, fontWeight: 700, marginBottom: 4 }}>{c.name}</div>
              <div style={{ color: COLORS.grey, fontSize: 12, marginBottom: 6 }}>{c.address}</div>

              <div style={{ display: "flex", gap: 12, marginBottom: 8 }}>
                <span style={{ color: COLORS.teal, fontSize: 12 }}>📍 {formatDistance(c.distance)}</span>
                <span style={{ color: COLORS.amber, fontSize: 12 }}>⭐ {c.rating} ({c.reviews} reviews)</span>
                <span style={{
                  color: c.status === "Open" ? COLORS.green : COLORS.red,
                  fontSize: 12,
                  fontWeight: 600
                }}>
                  {c.status === "Open" ? "● Open" : "○ Closed"}
                </span>
              </div>

              <div style={{ color: COLORS.grey, fontSize: 11, marginBottom: 8 }}>
                🕒 {c.workingHours}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                {c.services.slice(0, 3).map(service => (
                  <span key={service} style={{
                    background: COLORS.bg,
                    color: COLORS.white,
                    fontSize: 10,
                    padding: "2px 6px",
                    borderRadius: 6,
                    border: "1px solid rgba(255,255,255,0.1)"
                  }}>
                    {service}
                  </span>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => openGoogleMaps(c)}
                  style={{
                    ...styles.btnSecondary,
                    padding: "8px 16px",
                    fontSize: 12,
                    flex: 1
                  }}
                >
                  📍 Directions
                </button>
                <button
                  onClick={() => {
                    DataManager.saveCenter(c);
                    alert(`✅ ${c.name} saved to favorites!`);
                  }}
                  style={{
                    ...styles.btnGreen,
                    padding: "8px 16px",
                    fontSize: 12,
                    flex: 1
                  }}
                >
                  ❤️ Save
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PickupScreen({ navigate, user }) {
  const [addr, setAddr] = useState("");
  const [slot, setSlot] = useState("10:00 AM - 12:00 PM");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trackingId, setTrackingId] = useState(null);
  const [pickupDevice, setPickupDevice] = useState("Mobile");
  const [upcomingPickups, setUpcomingPickups] = useState([]);

  const slots = ["8:00 AM - 10:00 AM", "10:00 AM - 12:00 PM", "12:00 PM - 2:00 PM", "4:00 PM - 6:00 PM"];

  useEffect(() => {
    if (!user?.id) return;
    fetch(`/api/pickups?userId=${user.id}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setUpcomingPickups(data);
        }
      })
      .catch(() => setUpcomingPickups([]));
  }, [user]);

  const handleConfirm = async () => {
    if (!user?.id) return alert("Please login to request pickup.");
    setLoading(true);
    try {
      const data = await fetchJson("/api/pickup", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          address: addr,
          slot: slot,
          deviceDetails: pickupDevice
        })
      });

      setTrackingId(data.trackingId);
      setConfirmed(true);
      setUpcomingPickups(prev => [data, ...prev]);
    } catch (e) {
      alert(e.message || "Error scheduling pickup");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Request Pickup" subtitle="Demo request — use a fictional address" onBack={() => navigate(SCREENS.HOME)} />

      <div style={{ flex: 1, padding: "16px", overflowY: "auto", paddingBottom: 80 }}>
        {!confirmed ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <Label>Your Address</Label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", fontSize: 16 }}>📍</span>
                <input value={addr} onChange={e => setAddr(e.target.value)} style={{
                  ...styles.input, paddingLeft: 42,
                }} />
              </div>
            </div>

            <div>
              <Label>Select Time Slot</Label>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {slots.map((s, i) => (
                  <button key={i} onClick={() => setSlot(s)} style={{
                    background: slot === s ? "#0A2E14" : COLORS.card,
                    border: slot === s ? `2px solid ${COLORS.green}` : "1.5px solid rgba(255,255,255,0.07)",
                    borderRadius: 14, padding: "14px 16px", cursor: "pointer",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    transition: "all 0.2s",
                  }}>
                    <span style={{ color: COLORS.white, fontSize: 14 }}>🕐 {s}</span>
                    {slot === s && <span style={{ color: COLORS.green, fontSize: 18 }}>✓</span>}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: COLORS.card, borderRadius: 18, padding: 16, border: "1.5px solid rgba(255,255,255,0.07)" }}>
              <Label>Device to Pickup</Label>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                {['Mobile', 'Laptop', 'Battery', 'TV/Monitor'].map((dev, i) => (
                  <button key={i} onClick={() => setPickupDevice(dev)} style={{
                    background: pickupDevice === dev ? COLORS.green : "#0A2E14",
                    border: pickupDevice === dev ? `2px solid ${COLORS.green}` : `1px solid ${COLORS.green}40`,
                    borderRadius: 10, padding: "10px 12px", color: COLORS.white, fontSize: 12,
                    cursor: "pointer", flex: 1,
                  }}>
                    {dev}
                  </button>
                ))}
              </div>
            </div>

            <button onClick={handleConfirm} disabled={loading} style={{ ...styles.btnGreen, opacity: loading ? 0.7 : 1 }}>
              {loading ? "Scheduling..." : "Save Demo Request"}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, paddingTop: 20, textAlign: "center" }}>
            <div style={{ fontSize: 72 }}>🚚</div>
            <div style={{
              background: "#0A2E14", border: `2px solid ${COLORS.green}`,
              borderRadius: 24, padding: "24px 28px", width: "100%",
            }}>
              <div style={{ color: COLORS.green, fontSize: 22, fontWeight: 800, marginBottom: 8, fontFamily: "Georgia" }}>
                Demo Request Recorded ✅
              </div>
              <div style={{ color: COLORS.offWhite, fontSize: 14, marginBottom: 16 }}>Demo request saved. No real collection is booked.</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "Address", val: addr },
                  { label: "Time Slot", val: slot },
                  { label: "Tracking ID", val: trackingId },
                ].map((r, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.08)" : "none" }}>
                    <span style={{ color: COLORS.grey, fontSize: 13 }}>{r.label}</span>
                    <span style={{ color: COLORS.white, fontSize: 13, fontWeight: 600 }}>{r.val}</span>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => { setConfirmed(false); navigate(SCREENS.HOME); }} style={styles.btnGreen}>
              Back to Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RewardsScreen({ navigate, user, onBalance }) {
  const [tab, setTab] = useState("points");
  const [redeemed, setRedeemed] = useState({});
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState([]);
  const [rewards, setRewards] = useState({ totalPoints: 0, availablePoints: 0 });
  const [history, setHistory] = useState([]);

  useEffect(() => {
    // Load rewards and coupons from API
    loadRewardsData();
  }, [user]);

  const loadRewardsData = async () => {
    try {
      if (!user?.id) return;

      // Load rewards
      const rewardsRes = await fetch(`/api/rewards?userId=${user.id}`);
      if (rewardsRes.ok) {
        const rewardsData = await rewardsRes.json();
        setRewards(rewardsData);
        setRedeemed(Object.fromEntries((rewardsData.redeemedIds || []).map(id => [id,true])));
      }

      // Load coupons
      const couponsRes = await fetch("/api/coupons");
      if (couponsRes.ok) {
        const couponsData = await couponsRes.json();
        setCoupons(couponsData);
      }

      // Load history
      const historyRes = await fetch(`/api/history?userId=${user.id}`);
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        setHistory(Array.isArray(historyData) ? historyData : []);
      }
    } catch (error) {
      console.error("Error loading rewards data:", error);
    }
  };

  const leaders = [
    { name: "Priya S.",     pts: 1240, icon: "👑", color: COLORS.amber },
    { name: "Rahul M.",     pts: 980,  icon: "🥈", color: COLORS.grey  },
    { name: user?.name || "You", pts: user?.points || 0, icon: "🥉", color: "#CD7F32", isYou: true },
    { name: "Neha K.",      pts: 720,  icon: "4",  color: COLORS.teal  },
    { name: "Amit P.",      pts: 610,  icon: "5",  color: COLORS.teal  },
  ];

  const handleRedeem = async (coupon) => {
    if (rewards.availablePoints < coupon.pts) {
      alert("❌ Insufficient points! You need " + coupon.pts + " points.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/coupons/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          couponId: coupon.id,
          points: coupon.pts
        })
      });

      if (!response.ok) throw new Error("Failed to redeem");

      const result = await response.json();
      setRedeemed({ ...redeemed, [coupon.id]: true });

      // Update rewards
      setRewards({
        ...rewards,
        availablePoints: result.balance,
        totalPoints: result.balance
      });

      onBalance?.(result.balance);
      alert(`Demo reward redeemed: ${result.couponCode}. Not valid at any merchant.`);
    } catch (error) {
      console.error("Error redeeming coupon:", error);
      alert("❌ Failed to redeem coupon. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Demo Rewards" subtitle="Illustrative points and rewards only" onBack={() => navigate(SCREENS.HOME)} />

      {/* Points Summary */}
      <div style={{
        margin: "12px 16px 0",
        background: "linear-gradient(135deg, #0A2E14, #1A5E30)",
        borderRadius: 20, padding: "20px", border: `1.5px solid ${COLORS.green}40`,
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 600, marginBottom: 4 }}>
            🏆 {rewards.totalPoints >= 1000 ? "Platinum" : rewards.totalPoints >= 500 ? "Gold" : "Silver"} Recycler
          </div>
          <div style={{ color: COLORS.offWhite, fontSize: 12 }}>
            {rewards.totalPoints} total points earned
          </div>
          <div style={{ color: COLORS.green, fontSize: 11, marginTop: 2 }}>
            🎯 Keep recycling to earn more!
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: COLORS.green, fontSize: 28, fontWeight: 900 }}>{rewards.availablePoints}</div>
          <div style={{ color: COLORS.offWhite, fontSize: 12 }}>Available points</div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{
        margin: "16px 16px 0",
        background: COLORS.card,
        borderRadius: 16,
        padding: 4,
        display: "flex",
      }}>
        {[
          { key: "points", label: "🏆 Leaderboard", icon: "🏆" },
          { key: "coupons", label: "🎫 Coupons", icon: "🎫" },
          { key: "history", label: "📋 History", icon: "📋" }
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1,
              padding: "12px",
              borderRadius: 12,
              border: "none",
              background: tab === t.key ? COLORS.green : "transparent",
              color: tab === t.key ? COLORS.white : COLORS.grey,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.2s"
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, padding: "16px", overflowY: "auto", paddingBottom: 80 }}>
        {tab === "points" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
              🏆 Top Recyclers This Month
            </div>
            {leaders.map((l, i) => (
              <div key={i} style={{
                background: l.isYou ? `${COLORS.green}20` : COLORS.card,
                borderRadius: 16, padding: "16px",
                border: l.isYou ? `2px solid ${COLORS.green}` : "1px solid rgba(255,255,255,0.06)",
                display: "flex", alignItems: "center", gap: 14,
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: "50%",
                  background: l.color, display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 16, fontWeight: 700, color: COLORS.white
                }}>{l.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 600 }}>
                    {l.name} {l.isYou && "(You)"}
                  </div>
                  <div style={{ color: COLORS.grey, fontSize: 12 }}>
                    {l.pts} points recycled
                  </div>
                </div>
                <div style={{ color: l.color, fontSize: 18, fontWeight: 800 }}>{l.pts}</div>
              </div>
            ))}
          </div>
        )}

        {tab === "coupons" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
              🎫 Available Coupons
            </div>
            {coupons.length === 0 ? (
              <div style={{ color: COLORS.grey, textAlign: "center", padding: "20px" }}>
                Loading coupons...
              </div>
            ) : (
              coupons.map((coupon, i) => (
                <div key={coupon.id} style={{
                  background: COLORS.card,
                  borderRadius: 16, padding: "16px",
                  border: "1px solid rgba(255,255,255,0.06)",
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: 14,
                    background: `${COLORS.green}20`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 24
                  }}>{coupon.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: COLORS.white, fontSize: 15, fontWeight: 600 }}>
                      {coupon.brand} - {coupon.discount}
                    </div>
                    <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 2 }}>
                      {coupon.description}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ color: COLORS.green, fontSize: 14, fontWeight: 700 }}>
                      {coupon.pts} pts
                    </div>
                    <button
                      onClick={() => handleRedeem(coupon)}
                      disabled={rewards.availablePoints < coupon.pts || redeemed[coupon.id] || loading}
                      style={{
                        marginTop: 8,
                        padding: "6px 12px",
                        borderRadius: 8,
                        border: "none",
                        background: redeemed[coupon.id] ? COLORS.grey : COLORS.green,
                        color: COLORS.white,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: rewards.availablePoints >= coupon.pts && !redeemed[coupon.id] ? "pointer" : "not-allowed",
                        opacity: loading ? 0.6 : 1
                      }}
                    >
                      {redeemed[coupon.id] ? "✅ Redeemed" : loading ? "⏳ Redeeming..." : "🎫 Redeem"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "history" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
              📋 Redemption History
            </div>
            {history.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "40px 20px",
                color: COLORS.grey,
                fontSize: 14
              }}>
                No redemption history yet
              </div>
            ) : (
              history.slice().reverse().map((item, i) => (
                <div key={item.id || i} style={{
                  background: COLORS.card,
                  borderRadius: 16, padding: "16px",
                  border: "1px solid rgba(255,255,255,0.06)",
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 12,
                    background: `${COLORS.green}20`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18
                  }}>🎫</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 600 }}>
                      {item.item} recycled
                    </div>
                    <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 2 }}>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ color: COLORS.green, fontSize: 16, fontWeight: 700 }}>
                    +{item.points} pts
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileScreen({ navigate, user, onLogout }) {
  const [itemsCount, setItemsCount] = useState(0);

  useEffect(() => {
    if (user?.id) {
      fetch(`/api/history?userId=${user.id}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setItemsCount(data.length);
        })
        .catch(console.error);
    }
  }, [user]);

  const stats = [
    { label: "Recycled", val: itemsCount, unit: "items", icon: "♻️", color: COLORS.green },
    { label: "Earned",   val: user?.points ?? 0, unit: "points", icon: "⭐", color: COLORS.amber },
    { label: "Saved",    val: "₹" + (itemsCount * 120), unit: "cash", icon: "💰", color: COLORS.teal },
  ];
  const menu = [
    { icon: "📋", label: "My Recycling History", screen: SCREENS.HISTORY, color: COLORS.green },
    { icon: "🎁", label: "My Rewards",           screen: SCREENS.REWARDS, color: COLORS.amber },
    { icon: "◉", label: "Saved Centers",        screen: SCREENS.SAVED_CENTERS, color: COLORS.teal  },
    { icon: "🔔", label: "Notifications",        screen: null, color: "#FF6B6B"   },
    { icon: "⚙️", label: "Settings",             screen: null, color: COLORS.grey  },
  ];

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Profile" subtitle="Your account" onBack={() => navigate(SCREENS.HOME)} />

      <div style={{
        padding: "20px 20px 24px",
        background: "linear-gradient(135deg, #0A2E14, #0F2535)",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 72, height: 72, borderRadius: "50%",
          background: "linear-gradient(135deg, #2DC653, #1A9E3F)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 36, border: `3px solid ${COLORS.green}`,
          boxShadow: `0 0 20px ${COLORS.green}40`,
        }}>😊</div>
        <div style={{ color: COLORS.white, fontSize: 20, fontWeight: 800, fontFamily: "Georgia" }}>{user?.name || "Recycler"}</div>
        <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 2 }}>@{user?.username || "new_user"}</div>
        <div style={{ color: COLORS.green, fontSize: 12, fontWeight: 600, background: "#0A2E14", padding: "4px 14px", borderRadius: 20, border: `1px solid ${COLORS.green}40` }}>
          🏆 Green Recycler
        </div>
      </div>

      <div style={{ margin: "12px 16px 0", display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {stats.map((st, i) => (
          <div key={i} style={{
            background: COLORS.card, borderRadius: 16, padding: "14px 10px", textAlign: "center",
            border: `1.5px solid ${st.color}25`,
          }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{st.icon}</div>
            <div style={{ color: st.color, fontSize: 18, fontWeight: 800, fontFamily: "Georgia" }}>{st.val}</div>
            <div style={{ color: COLORS.grey, fontSize: 10, marginTop: 2 }}>{st.unit}</div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1, padding: "14px 16px", overflowY: "auto", paddingBottom: 80, display: "flex", flexDirection: "column", gap: 8 }}>
        {menu.map((m, i) => (
          <button key={i} onClick={() => m.screen && navigate(m.screen)} style={{
            background: COLORS.card, borderRadius: 16, padding: "16px",
            display: "flex", alignItems: "center", gap: 14, cursor: m.screen ? "pointer" : "not-allowed",
            border: "1.5px solid rgba(255,255,255,0.05)", transition: "all 0.2s",
            opacity: m.screen ? 1 : 0.6,
          }}>
            <div style={{ fontSize: 22, width: 32, textAlign: "center" }}>{m.icon}</div>
            <div style={{ flex: 1, color: COLORS.white, fontSize: 14, fontWeight: 600, textAlign: "left" }}>{m.label}</div>
            <div style={{ color: COLORS.grey, fontSize: 18 }}>›</div>
          </button>
        ))}

        <button onClick={() => onLogout()} style={{
          ...styles.btnOutline, marginTop: 10, borderColor: COLORS.red + "60", color: COLORS.red,
        }}>
          🚪 Log Out
        </button>
      </div>
    </div>
  );
}

function SavedCentersScreen({ navigate }) {
  const [savedCenters, setSavedCenters] = useState([]);

  useEffect(() => {
    setSavedCenters(DataManager.getSavedCenters());
  }, []);

  const handleRemove = (id) => {
    DataManager.removeSavedCenter(id);
    setSavedCenters(DataManager.getSavedCenters());
  };

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Saved Centers" subtitle="Your favorite drop locations" onBack={() => navigate(SCREENS.PROFILE)} />

      <div style={{ flex: 1, padding: "16px", overflowY: "auto", paddingBottom: 80 }}>
        {savedCenters.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>◉</div>
            <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 700 }}>No saved centers yet</div>
            <div style={{ color: COLORS.grey, fontSize: 13, marginTop: 8 }}>Visit nearby centers and save your favorites</div>
          </div>
        ) : (
          savedCenters.map((c, i) => (
            <div key={i} style={{
              background: COLORS.card, borderRadius: 18, padding: "16px",
              border: `1.5px solid ${c.color}40`, marginBottom: 12,
              display: "flex", alignItems: "flex-start", gap: 14,
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14, fontSize: 22,
                background: `${c.color}20`, display: "flex", alignItems: "center", justifyContent: "center",
                border: `1.5px solid ${c.color}40`, flexShrink: 0,
              }}>{c.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 700 }}>{c.name}</div>
                <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 4 }}>{c.address}</div>
                <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 6, display: "flex", gap: 10 }}>
                  <span>📍 {c.dist}</span>
                  <span>⭐ {c.rating}</span>
                </div>
              </div>
              <button onClick={() => handleRemove(c.id)} style={{
                background: c.color + "30", color: c.color,
                border: `1px solid ${c.color}`, borderRadius: 8, padding: "6px 10px",
                fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}>
                ✖ Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function HistoryScreen({ navigate, user }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    fetch(`/api/history?userId=${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setHistory(data);
        }
      })
      .catch(() => setHistory([]));
  }, [user]);

  return (
    <div style={{ ...styles.screen, background: COLORS.bg, display: "flex", flexDirection: "column" }}>
      <ScreenHeader title="Recycling History" subtitle="Your past donations" onBack={() => navigate(SCREENS.PROFILE)} />

      <div style={{ flex: 1, padding: "16px", overflowY: "auto", paddingBottom: 80, display: "flex", flexDirection: "column", gap: 10 }}>
        {history.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📦</div>
            <div style={{ color: COLORS.white, fontSize: 16, fontWeight: 700 }}>No recycling history yet</div>
            <div style={{ color: COLORS.grey, fontSize: 13, marginTop: 8 }}>Dispose an item to record your first history entry.</div>
          </div>
        ) : (
          history.map((h, i) => (
            <div key={i} style={{
              background: COLORS.card, borderRadius: 16, padding: 14,
              border: "1.5px solid rgba(255,255,255,0.06)",
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <div style={{ fontSize: 24 }}>📦</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: COLORS.white, fontSize: 14, fontWeight: 600 }}>{h.item}</div>
                <div style={{ color: COLORS.grey, fontSize: 11, marginTop: 2 }}>{new Date(h.createdAt).toLocaleDateString()}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: COLORS.green, fontSize: 15, fontWeight: 800 }}>+{h.points}</div>
                <div style={{ color: COLORS.green, fontSize: 10, fontWeight: 600, marginTop: 2 }}>✓ Completed</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function ScreenHeader({ title, subtitle, onBack }) {
  return (
    <div style={{
      padding: "16px 16px 14px",
      background: "linear-gradient(135deg, #0A2E14, #0F2535)",
      borderBottom: "1px solid rgba(255,255,255,0.06)",
      display: "flex", alignItems: "center", gap: 14,
    }}>
      <button aria-label="Back" onClick={onBack} style={{
        background: "rgba(255,255,255,0.08)", border: "none", borderRadius: 10,
        width: 36, height: 36, cursor: "pointer", color: COLORS.white, fontSize: 18, flexShrink: 0,
      }}>←</button>
      <div>
        <div style={{ color: COLORS.white, fontSize: 18, fontWeight: 800, fontFamily: "Georgia" }}>{title}</div>
        {subtitle && <div style={{ color: COLORS.grey, fontSize: 12, marginTop: 1 }}>{subtitle}</div>}
      </div>
    </div>
  );
}

function Label({ children }) {
  return <div style={{ color: COLORS.grey, fontSize: 12, fontWeight: 700, letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>{children}</div>;
}

function BottomNav({ current, navigate, isDesktopSidebar }) {
  const items = [
    { icon: "🏠", label: "Home",    screen: SCREENS.HOME    },
    { icon: "♻️", label: "Dispose", screen: SCREENS.DISPOSE },
    { icon: "📍", label: "Centers", screen: SCREENS.NEARBY  },
    { icon: "🎁", label: "Rewards", screen: SCREENS.REWARDS },
    { icon: "👤", label: "Profile", screen: SCREENS.PROFILE },
  ];

  // Desktop Sidebar Layout
  if (isDesktopSidebar) {
    return (
      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        width: "100%",
      }}>
        {items.map(it => (
          <button
            key={it.screen}
            aria-current={current === it.screen ? "page" : undefined}
            onClick={() => navigate(it.screen)}
            style={{
              background: current === it.screen ? "rgba(45, 198, 83, 0.15)" : "transparent",
              border: current === it.screen ? `2px solid ${COLORS.green}` : "1.5px solid rgba(45,198,83,0.2)",
              borderRadius: 12,
              padding: "12px 14px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 12,
              transition: "all 0.2s",
              color: current === it.screen ? COLORS.green : COLORS.grey,
              fontSize: 15,
              fontWeight: current === it.screen ? 700 : 600,
              fontFamily: "Trebuchet MS",
            }}
          >
            <span style={{ fontSize: 20 }}>{it.icon}</span>
            <span>{it.label}</span>
          </button>
        ))}
      </div>
    );
  }

  // Mobile Bottom Navigation Layout
  return (
    <div style={{
      position: "absolute", bottom: 0, left: 0, right: 0,
      background: "rgba(11,30,45,0.97)", backdropFilter: "blur(12px)",
      borderTop: "1px solid rgba(45,198,83,0.15)",
      display: "flex", padding: "8px 0 10px", zIndex: 100,
    }}>
      {items.map(it => (
        <button key={it.screen} aria-current={current === it.screen ? "page" : undefined} onClick={() => navigate(it.screen)} style={{
          flex: 1, background: "none", border: "none", cursor: "pointer",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "4px 0",
        }}>
          <div style={{
            fontSize: current === it.screen ? 22 : 19,
            filter: current === it.screen ? `drop-shadow(0 0 6px ${COLORS.green})` : "none",
            transition: "all 0.2s",
          }}>{it.icon}</div>
          <div style={{
            color: current === it.screen ? COLORS.green : COLORS.grey,
            fontSize: 10, fontWeight: current === it.screen ? 700 : 500,
          }}>{it.label}</div>
        </button>
      ))}
    </div>
  );
}

const styles = {
  screen: { width: "100%", height: "100%", position: "relative", overflow: "hidden" },
  btnGreen: {
    width: "100%", padding: "16px", border: "none", borderRadius: 16, cursor: "pointer",
    background: "linear-gradient(135deg, #2DC653, #1A9E3F)",
    color: "#0B1E2D", fontSize: 16, fontWeight: 800, fontFamily: "Trebuchet MS",
    boxShadow: "0 4px 20px rgba(45,198,83,0.35)", transition: "all 0.2s",
  },
  btnOutline: {
    width: "100%", padding: "14px", border: `1.5px solid ${COLORS.green}60`, borderRadius: 16, cursor: "pointer",
    background: "transparent", color: COLORS.green, fontSize: 15, fontWeight: 700, fontFamily: "Trebuchet MS",
    transition: "all 0.2s",
  },
  input: {
    width: "100%", padding: "13px 16px", border: "1.5px solid rgba(255,255,255,0.1)",
    borderRadius: 14, fontSize: 14, outline: "none", boxSizing: "border-box",
    background: COLORS.card, color: COLORS.white, fontFamily: "Trebuchet MS",
  },
};

export default function App() {
  const [screen, setScreen] = useState(SCREENS.SPLASH);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [greeting, setGreeting] = useState(getGreeting());
  const responsiveScreen = useResponsive();
  const responsivePadding = useResponsivePadding();

  // Initialize app data
  useEffect(() => {
    const initializeApp = async () => {
      try {
        localStorage.removeItem(STORAGE_KEYS.USER);
        localStorage.removeItem(STORAGE_KEYS.HISTORY);
        localStorage.removeItem(STORAGE_KEYS.REWARDS);
        localStorage.removeItem(STORAGE_KEYS.SAVED_CENTERS);
        const session = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
        if (session.ok) {
          const currentUser = await session.json();
          activeAccount=currentUser.id;
          setUser(currentUser);
          setScreen(SCREENS.HOME);
        } else if (session.status === 401) {
          setScreen(SCREENS.LOGIN);
        } else {
          throw new Error("Server unavailable");
        }

        // Update greeting
        setGreeting(getGreeting());
      } catch (err) {
        console.error('Error initializing app:', err);
        setError('Failed to load app data');
        setScreen(SCREENS.LOGIN);
      } finally {
        setLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Update greeting every minute
  useEffect(() => {
    const tick = () => setGreeting(getGreeting());
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = (loggedInUser) => {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER);
      activeAccount=loggedInUser.id;
      setUser(loggedInUser);
      setScreen(SCREENS.HOME);
      setError(null);
    } catch (err) {
      setError('Failed to save user data');
    }
  };

  const handleLogout = async () => {
    try {
      await fetchJson("/api/auth/logout",{method:"POST"});
      localStorage.removeItem(STORAGE_KEYS.USER);
      localStorage.removeItem(STORAGE_KEYS.HISTORY);
      localStorage.removeItem(STORAGE_KEYS.REWARDS);
      localStorage.removeItem(STORAGE_KEYS.SAVED_CENTERS);
      activeAccount=null;
      setUser(null);
      setScreen(SCREENS.LOGIN);
      setError(null);
    } catch (err) {
      alert("Could not securely sign out. Check your connection and try again.");
    }
  };

  const saveHistory = async (item, condition) => {
    if (!user?.id) return null;

    try {
      // Save to backend API
      const response = await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          item: item,
          condition
        })
      });

      if (!response.ok) throw new Error("Failed to save history");

      const savedItem = await response.json();

      // Update user stats locally
      const updatedUser = {
        ...user,
        points: savedItem.balance,
        itemsRecycled: (user.itemsRecycled || 0) + 1
      };
      setUser(updatedUser);

      return savedItem;
    } catch (err) {
      console.error('Error saving history:', err);
      return null;
    }
  };

  const calculateEnvironmentalImpact = (deviceType) => {
    const impacts = {
      'Mobile Phone': 'Prevents 40kg CO2 emissions',
      'Laptop': 'Saves 100kg CO2 emissions',
      'Battery': 'Prevents toxic waste leakage',
      'TV/Monitor': 'Reduces 80kg electronic waste',
      'Printer': 'Saves 60kg CO2 emissions',
      'Smartwatch': 'Prevents 20kg CO2 emissions'
    };
    return impacts[deviceType] || 'Reduces electronic waste';
  };

  // Show loading screen
  if (loading) {
    return (
      <div style={{
        ...styles.screen,
        background: COLORS.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20
      }}>
        <div style={{
          width: 60,
          height: 60,
          borderRadius: "50%",
          border: `4px solid ${COLORS.green}40`,
          borderTop: `4px solid ${COLORS.green}`,
          animation: "spin 1s linear infinite"
        }} />
        <div style={{ color: COLORS.white, fontSize: 16 }}>Loading EcoCycle...</div>
      </div>
    );
  }

  // Show error screen
  if (error) {
    return (
      <div style={{
        ...styles.screen,
        background: COLORS.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        padding: 20
      }}>
        <div style={{ color: COLORS.error, fontSize: 48 }}>⚠️</div>
        <div style={{ color: COLORS.white, fontSize: 20, textAlign: "center" }}>Oops! Something went wrong</div>
        <div style={{ color: COLORS.grey, fontSize: 14, textAlign: "center" }}>{error}</div>
        <button
          onClick={() => {
            setError(null);
            setScreen(SCREENS.LOGIN);
          }}
          style={{
            ...styles.btnGreen,
            padding: "12px 24px",
            fontSize: 16
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  const showNav = !!user && ![SCREENS.SPLASH, SCREENS.LOGIN].includes(screen);
  const isDesktopView = responsiveScreen?.isDesktop || false;

  const renderScreen = () => {
    if(!user && ![SCREENS.LOGIN, SCREENS.SPLASH].includes(screen)) return <LoginScreen onLogin={handleLogin} />;
    switch (screen) {
      case SCREENS.SPLASH:        return <SplashScreen onNext={() => setScreen(user ? SCREENS.HOME : SCREENS.LOGIN)} />;
      case SCREENS.LOGIN:         return <LoginScreen onLogin={handleLogin} />;
      case SCREENS.HOME:          return <HomeScreen navigate={setScreen} user={user} />;
      case SCREENS.DISPOSE:       return <DisposeScreen navigate={setScreen} user={user} onSaveHistory={saveHistory} />;
      case SCREENS.NEARBY:        return <NearbyScreen navigate={setScreen} />;
      case SCREENS.PICKUP:        return <PickupScreen navigate={setScreen} user={user} />;
      case SCREENS.REWARDS:       return <RewardsScreen navigate={setScreen} user={user} onBalance={points => setUser(current => current ? {...current,points} : current)} />;
      case SCREENS.PROFILE:       return <ProfileScreen navigate={setScreen} user={user} onLogout={handleLogout} />;
      case SCREENS.SAVED_CENTERS: return <SavedCentersScreen navigate={setScreen} />;
      case SCREENS.HISTORY:       return <HistoryScreen navigate={setScreen} user={user} />;
      default: return null;
    }
  };

  if (!responsiveScreen) return null; // Wait for screen size detection

  return (
    <>
      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: scale(0.7); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.05); opacity: 0.7; }
        }
        * { -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
        ::-webkit-scrollbar { width: 0px; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: "#050F15",
        display: "flex",
        alignItems: isDesktopView ? "stretch" : "center",
        justifyContent: "center",
        fontFamily: "'Trebuchet MS', sans-serif",
        padding: isDesktopView || responsiveScreen?.isMobile ? "0" : "12px",
        width: "100%",
      }}>
        {/* Desktop View - Sidebar + Full App */}
        {isDesktopView ? (
          <div style={{
            display: "flex",
            width: "100%",
            height: "100vh",
            background: "#050F15",
          }}>
            {/* Sidebar Navigation */}
            {showNav && <aside aria-label="EcoCycle navigation" style={{
              width: "260px",
              flexShrink: 0,
              background: COLORS.bg,
              borderRight: "1px solid rgba(45,198,83,0.2)",
              padding: "20px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}>
              <div style={{
                fontSize: 28,
                fontWeight: 900,
                color: COLORS.green,
                fontFamily: "'Georgia', serif",
                marginBottom: "20px",
                textAlign: "center",
              }}>
                ♻️ EcoCycle
              </div>

              <small style={{color:COLORS.grey,textAlign:"center",letterSpacing:1}}>EDUCATION DEMO</small>
              <BottomNav current={screen} navigate={setScreen} isDesktopSidebar={true} />
            </aside>}

            {/* Main Content Area */}
            <div style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              background: COLORS.bg,
              alignItems: showNav ? "stretch" : "center",
              justifyContent: showNav ? "flex-start" : "center",
            }}>
              <div style={{
                flex: 1,
                width: "100%",
                maxWidth: showNav ? "1440px" : "620px",
                margin: "0 auto",
                height: "100%",
                overflow: "hidden",
                background: COLORS.bg,
              }}>
                {renderScreen()}
              </div>
            </div>
          </div>
        ) : (
          /* Mobile & Tablet View */
          <div style={{ textAlign: "center", width: "100%" }}>
            <div style={responsiveScreen?.isMobile ? {} : { marginBottom: 16 }}>
              {!responsiveScreen?.isMobile && (
                <div style={{
                  display: "inline-block",
                  background: "#0F2535",
                  border: "2px solid rgba(45,198,83,0.25)",
                  borderRadius: 48,
                  padding: "6px 20px 6px 6px",
                  marginBottom: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}>
                  <div style={{
                    background: COLORS.green,
                    borderRadius: 20,
                    padding: "4px 12px",
                    color: "#0B1E2D",
                    fontSize: 12,
                    fontWeight: 800,
                  }}>DEMO</div>
                  <span style={{ color: COLORS.grey, fontSize: 13 }}>EcoCycle App</span>
                </div>
              )}
            </div>

            {/* Device Frame - Responsive */}
            <div style={{
              width: responsiveScreen?.isMobile ? "100%" : responsiveScreen?.isTablet ? "min(95vw, 500px)" : "100%",
              height: responsiveScreen?.isMobile ? "100dvh" : responsiveScreen?.isTablet ? "85vh" : "100%",
              background: "#000",
              borderRadius: responsiveScreen?.isMobile ? "0" : responsiveScreen?.isTablet ? "32px" : "48px",
              padding: responsiveScreen?.isMobile ? "0" : responsiveScreen?.isTablet ? "12px 8px" : "14px 8px",
              border: responsiveScreen?.isMobile ? "none" : responsiveScreen?.isTablet ? "6px solid #1A2A35" : "8px solid #1A2A35",
              boxShadow: responsiveScreen?.isMobile ? "none" : "0 0 60px rgba(45,198,83,0.15), 0 30px 80px rgba(0,0,0,0.6)",
              position: "relative",
              maxWidth: "500px",
              margin: "0 auto",
            }}>
              {/* Screen Content */}
              <div style={{
                width: "100%",
                height: "100%",
                borderRadius: responsiveScreen?.isMobile ? "0" : responsiveScreen?.isTablet ? "28px" : 40,
                overflow: "hidden",
                position: "relative",
                background: COLORS.bg,
                display: "flex",
                flexDirection: "column",
              }}>
                <div style={{
                  flex: 1,
                  overflow: "hidden",
                  width: "100%",
                }}>
                  {renderScreen()}
                </div>
                {showNav && <BottomNav current={screen} navigate={setScreen} />}
              </div>
            </div>

            {!responsiveScreen?.isMobile && (
              <div style={{
                color: COLORS.grey,
                fontSize: 12,
                marginTop: 16,
                textTransform: "uppercase",
                letterSpacing: 2,
              }}>
                {screen.replace(/_/g, " ")} SCREEN
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
