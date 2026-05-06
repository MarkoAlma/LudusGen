import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Eye, EyeOff, CheckCircle2, XCircle, X, Sparkles } from 'lucide-react';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { auth } from '../firebase/firebaseApp';

export default function UpdatePassword({ isOpen, onClose }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [mouseDownTarget, setMouseDownTarget] = useState(null);

  React.useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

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

  const isFormValid = oldPassword !== '' && isPasswordValid && doPasswordsMatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid || verifying) return;
    setVerifying(true);
    setError('');

    try {
      const user = auth.currentUser;

      if (!user || !user.email) {
        setError('You are not logged in');
        setVerifying(false);
        return;
      }

      const credential = EmailAuthProvider.credential(user.email, oldPassword);

      try {
        await reauthenticateWithCredential(user, credential);
      } catch (reauthError) {
        console.error('Reauthentication error:', reauthError);
        if (reauthError.code === 'auth/wrong-password' || reauthError.code === 'auth/invalid-credential') {
          setError('The provided old password is incorrect');
        } else if (reauthError.code === 'auth/too-many-requests') {
          setError('Too many unsuccessful attempts. Try again later.');
        } else {
          setError('Authentication error occurred');
        }
        setVerifying(false);
        return;
      }

      await updatePassword(user, newPassword);
      setSuccess(true);

      setTimeout(() => {
        onClose();
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setSuccess(false);
        setError('');
      }, 1500);
    } catch (err) {
      console.error('Password update error:', err);
      if (err.code === 'auth/weak-password') {
        setError('The password is too weak');
      } else if (err.code === 'auth/requires-recent-login') {
        setError('You need to log in again for this operation');
      } else {
        setError('An error occurred while changing the password');
      }
    } finally {
      setVerifying(false);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[10000] isolate flex items-start justify-center overflow-y-auto overscroll-contain bg-[#03000a]/90 px-3 py-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] backdrop-blur-2xl animate-fade-in sm:items-center sm:p-4"
        onMouseDown={(e) => {
          setMouseDownTarget(e.target);
        }}
        onMouseUp={(e) => {
          if (e.target === e.currentTarget && mouseDownTarget === e.currentTarget) {
            onClose();
          }
          setMouseDownTarget(null);
        }}
      >
        <div
          className="relative my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-[2rem] border border-white/10 bg-[#111111] text-white shadow-[0_8px_32px_rgba(0,0,0,0.55),0_0_60px_rgba(138,43,226,0.14)] backdrop-blur-xl animate-scale-inKetto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />

          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-50 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 p-6 md:p-8">
            {!success ? (
              <>
                <div className="text-center mb-8 pr-10">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 border border-primary/30 text-primary mb-4 shadow-[0_0_32px_rgba(138,43,226,0.24)]">
                    <Lock className="w-8 h-8" />
                  </div>
                  <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Security</p>
                  <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">
                    Update Password.
                  </h2>
                  <p className="text-gray-400 font-bold leading-relaxed">
                    Enter your current and new password
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <PasswordInput
                    label="Current Password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    visible={showOldPassword}
                    onToggle={() => setShowOldPassword(!showOldPassword)}
                    autoFocus
                  />

                  <PasswordInput
                    label="New Password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    visible={showNewPassword}
                    onToggle={() => setShowNewPassword(!showNewPassword)}
                    onCopy={handlePasswordCopyPaste}
                    onCut={handlePasswordCopyPaste}
                  />

                  {newPassword !== '' && !isPasswordValid && (
                    <div className="space-y-2 validation-message">
                      <ValidationRow valid={passwordValidation.minLength}>Minimum 8 characters</ValidationRow>
                      <ValidationRow valid={passwordValidation.hasUpperCase}>At least one uppercase letter</ValidationRow>
                      <ValidationRow valid={passwordValidation.hasSpecialChar}>At least one special character (!@#$%^&*...)</ValidationRow>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 pl-1">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 z-10">
                        <Lock className="w-5 h-5" />
                      </div>
                      <input
                        onCopy={handlePasswordCopyPaste}
                        onCut={handlePasswordCopyPaste}
                        onPaste={handlePasswordCopyPaste}
                        type={showNewPassword ? 'text' : 'password'}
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
                        <span>Passwords do not match</span>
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
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-5 h-5" />
                        Save Password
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
                  Save successful!
                </h2>
                <p className="text-gray-400 font-bold leading-relaxed mb-2">
                  Your password has been successfully changed.
                </p>
                <p className="text-xs font-black uppercase tracking-widest text-gray-500 inline-flex items-center justify-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Closing...
                </p>
              </div>
            )}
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

        @keyframes scale-inKetto {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }

        .animate-scale-inKetto {
          animation: scale-inKetto 0.3s ease-out;
        }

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
    </>
    ,
    document.body
  );
}

function PasswordInput({ label, value, onChange, visible, onToggle, autoFocus, ...props }) {
  return (
    <div>
      <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 pl-1">
        {label}
      </label>
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 z-10">
          <Lock className="w-5 h-5" />
        </div>
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder="••••••••"
          className="w-full h-12 pl-12 pr-12 rounded-xl bg-white/[0.04] border border-white/10 text-white font-bold placeholder-gray-600 hover:border-white/20 focus:outline-none focus:border-primary/50 focus:bg-white/[0.03] transition-all"
          autoFocus={autoFocus}
          {...props}
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-xl text-gray-400 hover:text-primary transition-colors z-10 cursor-pointer inline-flex items-center justify-center"
        >
          {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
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
