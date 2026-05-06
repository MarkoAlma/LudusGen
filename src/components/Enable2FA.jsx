import { useEffect, useState, useContext, useCallback } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { API_BASE } from "../api/client";
import { Shield, Smartphone, Key, Check, X, Sparkles, Copy, Download, AlertTriangle } from "lucide-react";
import { MyUserContext } from "../context/MyUserProvider";
import { auth } from "../firebase/firebaseApp";

export default function Enable2FA({ isOpen, onClose }) {
  const { user, refresh2FAStatus } = useContext(MyUserContext);
  const [qr, setQr] = useState(null);
  const [secret, setSecret] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [mouseDownTarget, setMouseDownTarget] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const getAuthHeaders = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error("Firebase auth session is not ready. Please refresh and try again.");
    }
    const token = await auth.currentUser.getIdToken(); // Firebase Auth instance → OK
    return { Authorization: `Bearer ${token}` };
  }, []);

  const fetchQr = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const headers = await getAuthHeaders();
      const res = await axios.get(`${API_BASE}/api/setup-mfa`, { headers });
      
      console.log('📥 QR Setup Response:', res.data);
      
      setQr(res.data.qr);
      setSecret(res.data.secret);
      setBackupCodes(res.data.backupCodes || []);
    } catch (err) {
      console.error("QR fetch error:", err);
      setError(err.response?.data?.message || err.message || "An error occurred while loading the QR code");
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (!isOpen || !user) return;

    const originalOverflow = document.body.style.overflow;
    fetchQr();
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [fetchQr, isOpen, user]);

  const handleVerify = async (e) => {
    e.preventDefault();
    
    // Debug információk
    console.log('🔐 Verifying 2FA Code:');
    console.log('Code:', code);
    console.log('Code type:', typeof code);
    console.log('Code length:', code.length);
    console.log('Secret:', secret);
    
    if (code.length !== 6) {
      console.warn('❌ Invalid code length:', code.length);
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      
      const headers = await getAuthHeaders();
      
      // Küldd el a kódot string-ként
      const payload = { 
        code: code.toString().trim() 
      };
      
      console.log('📤 Sending payload:', payload);
      
      const res = await axios.post(
        `${API_BASE}/api/verify-mfa`,
        payload,
        { headers }
      );
      
      console.log('✅ Verification response:', res.data);
      
      if (res.data.success) {
        setSuccess(true);
        setShowBackupCodes(true);
        
        // Frissítsd a 2FA státuszt a Context-ben
        await refresh2FAStatus();
      }
    } catch (err) {
      console.error("❌ Verify error:", err);
      console.error("Error response:", err.response?.data);
      setError(err.response?.data?.message || "Invalid code. Try again!");
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleDownloadBackupCodes = () => {
    const text = `LudusGen - 2FA Recovery Codes\n\n${backupCodes.join('\n')}\n\nAttention: Store these codes in a safe place!\nEach code can only be used once.`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '2fa-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFinish = () => {
    setQr(null);
    setSecret("");
    setBackupCodes([]);
    setCode("");
    setSuccess(false);
    setShowBackupCodes(false);
    setError(null);
    onClose();
  };

  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-[10000] isolate flex items-start justify-center overflow-y-auto overscroll-contain bg-[#03000a]/95 px-3 py-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] text-white backdrop-blur-2xl animate-fade-in sm:items-center sm:p-4"
        onMouseDown={(e) => setMouseDownTarget(e.target)}
        onMouseUp={(e) => {
          if (e.target === e.currentTarget && mouseDownTarget === e.currentTarget) {
            if (!showBackupCodes) {
              onClose();
            }
          }
          setMouseDownTarget(null);
        }}
      >
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[-18%] left-[-12%] h-[44vw] w-[44vw] rounded-full bg-primary/20 blur-[140px]" />
          <div className="absolute bottom-[-18%] right-[-12%] h-[44vw] w-[44vw] rounded-full bg-secondary/10 blur-[140px]" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#03000a] via-[#03000a]/95 to-[#03000a]" />
        </div>

        {/* Modal */}
        <div
          className="relative my-auto w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/10 bg-[#111111] text-white shadow-[0_8px_32px_rgba(0,0,0,0.55),0_0_60px_rgba(138,43,226,0.16)] animate-scale-in"
          onClick={(e) => e.stopPropagation()}
          style={{
            maxHeight: "calc(100dvh - 1.5rem)",
          }}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
          {/* Close Button */}
          {!showBackupCodes && (
            <button
              onClick={onClose}
              className="absolute top-5 right-5 z-50 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 transition-all duration-200 text-gray-400 hover:border-white/20 hover:bg-white/10 hover:text-white group cursor-pointer"
            >
              <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
            </button>
          )}

          {/* Scrollable Content */}
          <div className="custom-scrollbar max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain">
            <div className="relative z-10 p-5 sm:p-8">
              {/* Logo & Title */}
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 text-primary mb-4 shadow-[0_0_32px_rgba(138,43,226,0.24)]">
                  <Shield className="w-8 h-8" />
                </div>

                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Security</p>
                <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">
                  Two-Factor Authentication
                </h2>
                <p className="text-gray-400 text-sm font-bold leading-relaxed">
                  Protect your account with an extra layer of security
                </p>
              </div>

              {/* Loading State */}
              {loading && (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mb-4" />
                  <p className="text-gray-400 text-sm font-bold">Loading QR code...</p>
                </div>
              )}

              {/* Error State */}
              {!loading && error && !qr && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/30 mb-4">
                    <X className="w-8 h-8 text-red-400" />
                  </div>
                  <p className="text-red-300 mb-5 text-sm font-bold leading-relaxed">{error}</p>
                  <button
                    onClick={fetchQr}
                    className="min-h-11 px-6 py-2.5 rounded-xl border border-primary/50 bg-primary text-white text-xs font-black uppercase tracking-widest transition-all duration-200 hover:brightness-110 hover:shadow-[0_0_30px_rgba(138,43,226,0.3)] cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Backup Codes Display */}
              {!loading && showBackupCodes && success && (
                <div className="space-y-5">
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-green-500/10 border border-green-500/30 mb-4 animate-scale-check shadow-[0_0_32px_rgba(16,185,129,0.16)]">
                      <Check className="w-8 h-8 text-green-500" />
                    </div>
                    <h3 className="text-2xl font-black italic tracking-tighter text-white mb-2">Activation successful!</h3>
                    <p className="text-gray-400 text-sm font-bold">2FA has been successfully enabled</p>
                  </div>

                  {/* Warning Box */}
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
                    <div className="flex gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-amber-200 font-semibold mb-1">
                          Important: Save your recovery codes!
                        </p>
                        <p className="text-xs text-amber-300/80">
                          You can use these to log in if you lose access to your authenticator app.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Backup Codes */}
                  <div>
                    <h4 className="text-white font-semibold mb-3 text-center text-sm">Recovery Codes</h4>
                    <div className="grid grid-cols-2 gap-2 p-4 bg-black/30 rounded-xl border border-purple-500/20">
                      {backupCodes.map((code, index) => (
                        <div
                          key={index}
                          className="px-3 py-2.5 bg-white/[0.04] rounded-lg text-center font-mono text-sm text-purple-300 border border-white/10 hover:border-primary/40 transition-colors"
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-3 pt-2">
                    <button
                      onClick={handleDownloadBackupCodes}
                      className="w-full min-h-12 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-gray-300 hover:text-white text-xs font-black uppercase tracking-widest transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-5 h-5" />
                      Download codes (.txt)
                    </button>

                    <button
                      onClick={handleFinish}
                      className="w-full min-h-12 rounded-xl bg-primary border border-primary/50 text-white text-xs font-black uppercase tracking-widest hover:brightness-110 shadow-[0_0_30px_rgba(138,43,226,0.3)] transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sparkles className="w-5 h-5" />
                      Done, close
                    </button>
                  </div>

                  <p className="text-xs text-gray-500 text-center pt-1">
                    Each recovery code can only be used once
                  </p>
                </div>
              )}

              {/* Setup Steps */}
              {!loading && !showBackupCodes && qr && (
                <div className="space-y-5">
                  {/* Steps */}
                  <div className="space-y-4">
                    {/* Step 1 */}
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-black text-sm">
                        1
                      </div>
                      <div>
                        <h3 className="text-white font-black mb-1 text-sm">Install the application</h3>
                        <p className="text-gray-400 text-xs font-bold leading-relaxed">
                          Download Google Authenticator, Authy, or a similar app
                        </p>
                      </div>
                    </div>

                    {/* Step 2 */}
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-black text-sm">
                        2
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-black mb-3 text-sm">Scan the QR code</h3>
                        <div className="mb-3 flex justify-center rounded-xl bg-white p-3 shadow-[0_0_30px_rgba(255,255,255,0.08)]">
                          <img src={qr} alt="2FA QR Code" className="h-36 w-36 sm:h-40 sm:w-40" />
                        </div>
                        
                        {/* Manual Entry Option */}
                        <details className="group">
                          <summary className="text-xs text-purple-400 hover:text-purple-300 cursor-pointer list-none flex items-center gap-2 transition-colors">
                            <span className="font-bold">Or enter the code manually</span>
                            <svg className="w-3.5 h-3.5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </summary>
                          <div className="mt-3 p-3 bg-white/[0.04] rounded-xl border border-white/10">
                            <p className="text-xs text-gray-400 mb-2">Secret key:</p>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 px-3 py-2 bg-black/50 rounded-lg text-purple-300 text-xs font-mono break-all">
                                {secret}
                              </code>
                              <button
                                onClick={handleCopySecret}
                                className="min-h-11 min-w-11 rounded-lg bg-white/5 hover:bg-white/10 text-purple-300 transition-all duration-200 hover:scale-105 cursor-pointer inline-flex items-center justify-center"
                                title="Copy"
                              >
                                {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>

                    {/* Step 3 */}
                    <div className="flex gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-black text-sm">
                        3
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-black mb-3 text-sm">Enter the 6-digit code</h3>
                        <form onSubmit={handleVerify}>
                          <div className="relative">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                              <Key className="w-5 h-5" />
                            </div>
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              value={code}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                                setCode(val);
                                setError(null);
                              }}
                              placeholder="123456"
                              maxLength={6}
                              autoComplete="off"
                              className={`w-full h-12 pl-12 pr-4 rounded-xl bg-white/[0.04] border ${
                                error ? "border-red-500/50 animate-shake" : "border-white/10 hover:border-white/20 focus:border-primary/50"
                              } text-white text-center text-xl font-black tracking-widest placeholder-gray-600 focus:outline-none focus:bg-white/[0.03] transition-all`}
                            />
                          </div>

                          {error && (
                            <div className="flex items-center gap-1 mt-2 text-red-400 text-xs animate-fadeIn">
                              <X className="w-3 h-3" />
                              <span>{error}</span>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={code.length !== 6 || verifying}
                            className={`w-full mt-4 py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${
                              code.length === 6 && !verifying
                                ? "bg-primary border border-primary/50 text-white shadow-[0_0_30px_rgba(138,43,226,0.3)] hover:brightness-110 cursor-pointer"
                                : "bg-white/5 border border-white/10 text-white/40 cursor-not-allowed"
                            }`}
                          >
                            {verifying ? (
                              <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                <span>Verifying...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-5 h-5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>

                  {/* Info box */}
                  <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20">
                    <div className="flex gap-3">
                      <Smartphone className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-gray-300 leading-relaxed">
                          <span className="font-semibold text-white">Tip:</span> After activation, you will receive recovery codes that you can use to log in if you lose your phone.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }

        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-scale-in {
          animation: scale-in 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes scale-check {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); }
        }
        .animate-scale-check {
          animation: scale-check 0.5s ease-in-out;
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-8px); }
          75% { transform: translateX(8px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(168, 85, 247, 0.3);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(168, 85, 247, 0.5);
        }
      `}</style>
    </>
    ,
    document.body
  );
}
