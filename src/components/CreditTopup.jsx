import { useState, useEffect, useContext, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Zap,
  CheckCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Star,
  Rocket,
  Crown,
} from "lucide-react";
import { MyUserContext } from "../context/MyUserProvider";
import { auth } from "../firebase/firebaseApp";
import axios from "axios";
import { API_BASE } from "../api/client";

const PACKAGES = [
  {
    id: "starter",
    name: "Starter",
    amount: 100,
    price: "Ingyenes",
    priceNum: 0,
    icon: Sparkles,
    glowColor: "rgba(100,116,139,0.45)",
    badge: null,
    perCredit: "-",
  },
  {
    id: "basic",
    name: "Basic",
    amount: 500,
    price: "$4.99",
    priceNum: 4.99,
    icon: Star,
    glowColor: "rgba(138,43,226,0.5)",
    badge: null,
    perCredit: "$0.0100",
  },
  {
    id: "pro",
    name: "Pro",
    amount: 1000,
    price: "$9.99",
    priceNum: 9.99,
    icon: Rocket,
    glowColor: "rgba(255,0,127,0.5)",
    badge: "Ajánlott",
    perCredit: "$0.0100",
  },
  {
    id: "ultra",
    name: "Ultra",
    amount: 5000,
    price: "$39.99",
    priceNum: 39.99,
    icon: Crown,
    glowColor: "rgba(0,229,255,0.42)",
    badge: "Legjobb ár",
    perCredit: "$0.0080",
  },
];

function AnimatedNumber({ value }) {
  const [displayed, setDisplayed] = useState(value);

  useEffect(() => {
    const start = displayed;
    const end = value;
    if (start === end) return;
    const diff = end - start;
    const duration = 600;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return <span>{displayed.toLocaleString("hu-HU")}</span>;
}

export default function CreditTopup({ isOpen, onClose }) {
  const { user, updateUser } = useContext(MyUserContext);

  const [credits, setCredits] = useState(user?.credits ?? 0);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchingHistory, setFetchingHistory] = useState(false);
  const [successPkg, setSuccessPkg] = useState(null);
  const [error, setError] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [mouseDownTarget, setMouseDownTarget] = useState(null);
  const [hasClaimedFree, setHasClaimedFree] = useState(
    user?.hasClaimedFreeCredits ?? false
  );

  useEffect(() => {
    setCredits(user?.credits ?? 0);
    setHasClaimedFree(user?.hasClaimedFreeCredits ?? false);
  }, [user?.credits, user?.hasClaimedFreeCredits]);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await axios.get(`${API_BASE}/api/get-credits`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setCredits(res.data.credits);
        updateUser({ credits: res.data.credits });
      }
    } catch (err) {
      console.error("get-credits error:", err);
      setError("Nem sikerült betölteni az egyenleget: " + (err.response?.data?.message || err.message));
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (isOpen) {
      loadData();
      setSelectedPkg(null);
      setSuccessPkg(null);
      setError(null);
      setShowHistory(false);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const loadHistory = async () => {
    if (fetchingHistory) return;
    setFetchingHistory(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await axios.get(`${API_BASE}/api/credit-history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) setTransactions(res.data.transactions);
    } catch (err) {
      console.error("credit-history error:", err);
    } finally {
      setFetchingHistory(false);
    }
  };

  const toggleHistory = async () => {
    if (!showHistory && transactions.length === 0) await loadHistory();
    setShowHistory((v) => !v);
  };

  const handleAddCredits = async () => {
    if (!selectedPkg || loading) return;
    setLoading(true);
    setError(null);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await axios.post(
        `${API_BASE}/api/add-credits`,
        { packageId: selectedPkg },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        const pkg = PACKAGES.find((p) => p.id === selectedPkg);
        setSuccessPkg(pkg);
        setCredits(res.data.credits);
        updateUser({ credits: res.data.credits });
        if (selectedPkg === "starter") {
          setHasClaimedFree(true);
          updateUser({ credits: res.data.credits, hasClaimedFreeCredits: true });
        }
        setTransactions([]);
        setTimeout(() => {
          setSuccessPkg(null);
          setSelectedPkg(null);
        }, 2500);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Hiba történt a feltöltés során");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || typeof document === "undefined") return null;

  const selectedPkgData = PACKAGES.find((p) => p.id === selectedPkg);

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] isolate flex items-start justify-center overflow-y-auto overscroll-contain bg-[#03000a]/90 px-3 py-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] text-white backdrop-blur-2xl sm:items-center sm:p-4"
      onMouseDown={(e) => setMouseDownTarget(e.target)}
      onMouseUp={(e) => {
        if (e.target === e.currentTarget && mouseDownTarget === e.currentTarget) onClose();
        setMouseDownTarget(null);
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#111111] shadow-[0_8px_32px_rgba(0,0,0,0.55),0_0_60px_rgba(138,43,226,0.14)] backdrop-blur-xl animate-credit-modal-in"
        style={{ maxHeight: "calc(100dvh - 1.5rem)", overflowY: "auto", overscrollBehavior: "contain" }}
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

        <div className="flex items-start justify-between gap-4 p-6 pb-0 md:p-8 md:pb-0">
          <div>
            <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-[0_0_32px_rgba(138,43,226,0.24)]">
              <Zap size={24} />
            </div>
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Credits</p>
            <h2 className="text-3xl font-black italic tracking-tighter text-white">
              Kredit Feltöltés.
            </h2>
            <p className="mt-2 max-w-md text-sm font-bold leading-relaxed text-gray-500">
              Válassz egy csomagot a kredit egyenleged bővítéséhez.
            </p>
          </div>

          <button
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 flex-shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 md:p-8">
          <div className="relative mb-5 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/20 blur-3xl" />
            <div className="relative flex items-center justify-between gap-4">
              <div>
                <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-gray-500">Jelenlegi egyenleg</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black italic leading-none tracking-tighter text-white">
                    <AnimatedNumber value={credits} />
                  </span>
                  <span className="text-sm font-black uppercase tracking-widest text-primary">kredit</span>
                </div>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                <Zap size={24} />
              </div>
            </div>
          </div>

          {successPkg && (
            <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-500/30 bg-green-500/10 p-4">
              <CheckCircle size={22} className="text-green-400" />
              <div>
                <p className="text-sm font-black text-green-300">Sikeres feltöltés!</p>
                <p className="text-xs font-bold text-green-300/80">
                  +{successPkg.amount.toLocaleString("hu-HU")} kredit hozzáadva
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-300">
              {error}
            </div>
          )}

          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.25em] text-gray-500">Válassz csomagot</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PACKAGES.map((pkg) => {
              const Icon = pkg.icon;
              const isSelected = selectedPkg === pkg.id;
              const isDisabled = pkg.id === "starter" && hasClaimedFree;

              return (
                <button
                  key={pkg.id}
                  onClick={() => {
                    if (isDisabled) return;
                    setSelectedPkg(isSelected ? null : pkg.id);
                    setError(null);
                  }}
                  className={`relative rounded-3xl border p-5 text-left transition-all ${
                    isDisabled
                      ? "cursor-not-allowed border-white/5 bg-white/[0.02] opacity-45"
                      : "cursor-pointer border-white/10 bg-white/[0.03] hover:border-primary/35 hover:bg-white/[0.05]"
                  } ${isSelected ? "scale-[1.02] border-primary/60 bg-primary/10" : ""}`}
                  style={isSelected ? { boxShadow: `0 0 28px ${pkg.glowColor}` } : undefined}
                >
                  {isDisabled && (
                    <div className="absolute right-4 top-3 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[9px] font-black uppercase tracking-widest text-gray-300">
                      Már igénybe vetted
                    </div>
                  )}

                  {pkg.badge && !isDisabled && (
                    <div className="absolute right-4 top-3 rounded-full border border-white/10 bg-primary px-3 py-1 text-[9px] font-black uppercase tracking-widest text-white">
                      {pkg.badge}
                    </div>
                  )}

                  <div
                    className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 text-white"
                    style={{ backgroundColor: pkg.glowColor }}
                  >
                    <Icon size={18} />
                  </div>

                  <p className="mb-1 text-base font-black text-white">{pkg.name}</p>
                  <p className="mb-2 text-3xl font-black italic tracking-tighter text-primary">
                    {pkg.amount.toLocaleString("hu-HU")}
                    <span className="ml-1 text-xs not-italic tracking-widest text-gray-500">kr</span>
                  </p>
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-sm font-black ${pkg.price === "Ingyenes" ? "text-green-400" : "text-gray-400"}`}>
                      {pkg.price}
                    </p>
                    <p className="text-[10px] font-bold text-gray-600">{pkg.perCredit}/cr</p>
                  </div>

                  {isSelected && (
                    <div className="absolute bottom-4 right-4 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white shadow-[0_0_20px_rgba(138,43,226,0.35)]">
                      <CheckCircle size={15} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <button
            onClick={handleAddCredits}
            disabled={!selectedPkg || loading}
            className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-6 text-xs font-black uppercase tracking-widest transition-all ${
              selectedPkg && !loading
                ? "cursor-pointer border-primary/50 bg-primary text-white shadow-[0_0_30px_rgba(138,43,226,0.3)] hover:brightness-110"
                : "cursor-not-allowed border-white/10 bg-white/5 text-white/40"
            }`}
          >
            {loading ? (
              <>
                <div className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Feltöltés folyamatban...</span>
              </>
            ) : selectedPkgData ? (
              <>
                <Zap size={18} />
                <span>
                  {selectedPkgData.amount.toLocaleString("hu-HU")} kredit hozzáadása - {selectedPkgData.price}
                </span>
              </>
            ) : (
              <span>Válassz egy csomagot</span>
            )}
          </button>

          <div className="mt-5">
            <button
              onClick={toggleHistory}
              className="flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-black text-gray-400 transition-all hover:border-white/20 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Clock size={16} />
                Tranzakció előzmények
              </span>
              {fetchingHistory ? (
                <div className="h-4 w-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
              ) : showHistory ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            {showHistory && (
              <div className="mt-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] animate-credit-modal-in">
                {transactions.length === 0 ? (
                  <div className="p-6 text-center text-sm font-bold text-gray-600">
                    Nincs tranzakció előzmény
                  </div>
                ) : (
                  transactions.map((tx, i) => (
                    <div
                      key={tx.id}
                      className={`flex items-center justify-between gap-4 p-4 ${
                        i < transactions.length - 1 ? "border-b border-white/5" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                          <Zap size={15} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-gray-200">{tx.packageName} csomag</p>
                          <p className="text-xs font-bold text-gray-600">
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleDateString("hu-HU", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "-"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black text-green-400">+{tx.amount?.toLocaleString("hu-HU")}</p>
                        <p className="text-xs font-bold text-gray-600">{tx.price}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes creditModalIn {
          from { opacity: 0; transform: scale(0.96) translateY(12px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-credit-modal-in {
          animation: creditModalIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>
    </div>
    ,
    document.body
  );
}
