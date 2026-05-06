import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, CheckCircle2, XCircle, Sparkles, ArrowLeft } from 'lucide-react';
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../firebase/firebaseApp';
import { useNavigate } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';

export default function ResetPassword() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [oobCode, setOobCode] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handlePasswordCopyPaste = (e) => {
    e.preventDefault();
    return false;
  };

  const passwordValidation = {
    minLength: newPassword.length >= 8,
    hasUpperCase: /\p{Lu}/u.test(newPassword),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword)
  };

  const isPasswordValid =
    passwordValidation.minLength &&
    passwordValidation.hasUpperCase &&
    passwordValidation.hasSpecialChar;

  const doPasswordsMatch =
    newPassword !== '' &&
    confirmPassword !== '' &&
    newPassword === confirmPassword;

  const isFormValid = isPasswordValid && doPasswordsMatch;

  useEffect(() => {
    const code = searchParams.get('oobCode');
    const mode = searchParams.get('mode');

    console.log('URL params:', { mode, code: code ? 'exists' : 'missing' });

    if (!code) {
      if (!oobCode) {
        setError('Érvénytelen vagy lejárt link');
        setLoading(false);
      }
      return;
    }

    if (mode !== 'resetPassword') {
      setError('Érvénytelen vagy lejárt link');
      setLoading(false);
      return;
    }

    if (!oobCode) {
      setOobCode(code);
      setSearchParams({});

      verifyPasswordResetCode(auth, code)
        .then((emailAddress) => {
          console.log('Email verified:', emailAddress);
          setEmail(emailAddress);
          setLoading(false);
        })
        .catch((err) => {
          console.error('Verification error:', err);
          if (err.code === 'auth/expired-action-code') {
            setError('A link lejárt. Kérj új jelszó-visszaállító emailt.');
          } else if (err.code === 'auth/invalid-action-code') {
            setError('Érvénytelen link. Lehet, hogy már használtad.');
          } else {
            setError('Hiba történt a link ellenőrzése során.');
          }
          setLoading(false);
        });
    }
  }, [searchParams, setSearchParams, oobCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid || verifying) return;

    setVerifying(true);
    setError('');

    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setSuccess(true);

      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      console.error('Password reset error:', err);
      if (err.code === 'auth/weak-password') {
        setError('A jelszó túl gyenge');
      } else if (err.code === 'auth/expired-action-code') {
        setError('A link lejárt');
      } else {
        setError('Hiba történt a jelszó visszaállítása során');
      }
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <AuthStage>
        <StatusCard>
          <div className="mx-auto mb-5 h-12 w-12 rounded-full border-4 border-white/10 border-t-primary animate-spin" />
          <p className="text-sm font-black uppercase tracking-[0.28em] text-gray-400">Link ellenőrzése...</p>
        </StatusCard>
      </AuthStage>
    );
  }

  if (error && !email) {
    return (
      <AuthStage>
        <StatusCard>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/30 mb-6 shadow-[0_0_32px_rgba(239,68,68,0.16)]">
            <XCircle className="w-10 h-10 text-red-400" />
          </div>
          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-red-300">Password reset</p>
          <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">Hiba történt</h2>
          <p className="text-gray-400 font-bold leading-relaxed mb-8">{error}</p>
          <button
            onClick={() => navigate('/')}
            className="w-full min-h-12 rounded-xl border border-primary/50 bg-primary px-6 text-xs font-black uppercase tracking-widest text-white shadow-[0_0_30px_rgba(138,43,226,0.3)] transition-all hover:brightness-110 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Vissza a főoldalra
          </button>
        </StatusCard>
      </AuthStage>
    );
  }

  return (
    <AuthStage>
      <div className="relative z-10 my-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
        <div className="p-6 md:p-8">
          {!success ? (
            <>
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 text-primary mb-4 shadow-[0_0_32px_rgba(138,43,226,0.24)]">
                  <Lock className="w-8 h-8" />
                </div>
                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Security</p>
                <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">
                  Új jelszó beállítása
                </h2>
                <p className="text-gray-400 font-bold leading-relaxed">
                  Fiók: <span className="text-primary">{email}</span>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 pl-1">
                    Új jelszó
                  </label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 z-10">
                      <Lock className="w-5 h-5" />
                    </div>
                    <input
                      onCopy={handlePasswordCopyPaste}
                      onCut={handlePasswordCopyPaste}
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-12 pl-12 pr-12 rounded-xl bg-white/[0.04] border border-white/10 text-white font-bold placeholder-gray-600 hover:border-white/20 focus:outline-none focus:border-primary/50 focus:bg-white/[0.03] transition-all"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-xl text-gray-400 hover:text-primary transition-colors z-10 cursor-pointer inline-flex items-center justify-center"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  {newPassword !== '' && !isPasswordValid && (
                    <div className="mt-3 space-y-2 validation-message">
                      <ValidationRow valid={passwordValidation.minLength}>Minimum 8 karakter</ValidationRow>
                      <ValidationRow valid={passwordValidation.hasUpperCase}>Legalább egy nagybetű</ValidationRow>
                      <ValidationRow valid={passwordValidation.hasSpecialChar}>Legalább egy speciális karakter (!@#$%^&*...)</ValidationRow>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 pl-1">
                    Jelszó megerősítése
                  </label>
                  <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 z-10">
                      <Lock className="w-5 h-5" />
                    </div>
                    <input
                      onCopy={handlePasswordCopyPaste}
                      onCut={handlePasswordCopyPaste}
                      onPaste={handlePasswordCopyPaste}
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className={`w-full h-12 pl-12 pr-4 rounded-xl bg-white/[0.04] border ${
                        confirmPassword !== '' && !doPasswordsMatch
                          ? 'border-red-500/50'
                          : 'border-white/10 hover:border-white/20 focus:border-primary/50'
                      } text-white font-bold placeholder-gray-600 focus:outline-none focus:bg-white/[0.03] transition-all`}
                    />
                  </div>
                  {confirmPassword !== '' && !doPasswordsMatch && (
                    <div className="flex items-center gap-2 mt-3 text-xs font-bold text-red-400 validation-message">
                      <XCircle className="w-3 h-3" />
                      <span>A jelszavak nem egyeznek</span>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 validation-message">
                    <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <span className="text-red-300 text-sm font-bold">{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!isFormValid || verifying}
                  style={{ cursor: (isFormValid && !verifying) ? 'pointer' : 'not-allowed' }}
                  className={`w-full min-h-12 rounded-xl border px-6 text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all duration-300 ${
                    (isFormValid && !verifying)
                      ? 'bg-primary border-primary/50 text-white shadow-[0_0_30px_rgba(138,43,226,0.3)] hover:brightness-110'
                      : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
                  }`}
                >
                  {verifying ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Mentés...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      Jelszó mentése
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-green-500/10 border border-green-500/30 mb-6 animate-scale-check shadow-[0_0_32px_rgba(16,185,129,0.16)]">
                <CheckCircle2 className="w-10 h-10 text-green-400" />
              </div>
              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Security</p>
              <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">
                Sikeres mentés!
              </h2>
              <p className="text-gray-400 font-bold leading-relaxed mb-2">
                A jelszavad sikeresen megváltozott.
              </p>
              <p className="text-xs font-black uppercase tracking-widest text-gray-500 inline-flex items-center justify-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Átirányítás a főoldalra...
              </p>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes scale-check {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        .animate-scale-check {
          animation: scale-check 0.6s ease-in-out;
        }

        .validation-message {
          opacity: 0;
          animation: fadeIn 0.4s ease-out forwards;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </AuthStage>
  );
}

function AuthStage({ children }) {
  return (
    <div className="relative isolate flex min-h-[100dvh] items-start justify-center overflow-y-auto overflow-x-hidden bg-[#03000a] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+2rem)] pt-[calc(env(safe-area-inset-top,0px)+6rem)] text-white sm:items-center sm:py-24">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-18%] left-[-12%] h-[44vw] w-[44vw] rounded-full bg-primary/25 blur-[140px]" />
        <div className="absolute bottom-[-18%] right-[-12%] h-[44vw] w-[44vw] rounded-full bg-secondary/15 blur-[140px]" />
        <div className="absolute top-[34%] left-[40%] h-[32vw] w-[32vw] rounded-full bg-accent/10 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_32%),linear-gradient(to_bottom,rgba(3,0,10,0.25),#03000a)]" />
      </div>
      {children}
    </div>
  );
}

function StatusCard({ children }) {
  return (
    <div className="relative z-10 my-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 text-center shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-xl sm:p-8">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      {children}
    </div>
  );
}

function ValidationRow({ valid, children }) {
  return (
    <div className={`flex items-center gap-2 text-xs font-bold transition-all duration-300 ${valid ? 'text-green-400' : 'text-red-400'}`}>
      {valid ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
      <span>{children}</span>
    </div>
  );
}
