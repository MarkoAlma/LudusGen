/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, XCircle, Mail, Sparkles } from 'lucide-react';
import { applyActionCode } from 'firebase/auth';
import { auth } from '../firebase/firebaseApp';
import { useNavigate } from 'react-router-dom';
import { useSearchParams } from 'react-router-dom';

export default function VerifyEmail() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [oobCode, setOobCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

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

    if (mode !== 'verifyEmail') {
      setError('Érvénytelen link típus');
      setLoading(false);
      return;
    }

    if (!oobCode) {
      console.log('Applying action code:', code);
      setOobCode(code);

      applyActionCode(auth, code)
        .then(() => {
          console.log('Email successfully verified');
          setSearchParams({});
          setSuccess(true);
          setLoading(false);

          setTimeout(() => {
            navigate('/');
          }, 2000);
        })
        .catch((err) => {
          console.error('Verification error:', err);
          console.error('Error code:', err.code);
          console.error('Error message:', err.message);

          setSearchParams({});

          if (err.code === 'auth/expired-action-code') {
            setError('A link lejárt. Kérj új megerősítő emailt.');
          } else if (err.code === 'auth/invalid-action-code') {
            setError('Érvénytelen link. Lehet, hogy már használtad.');
          } else if (err.code === 'auth/user-disabled') {
            setError('Ez a fiók le van tiltva.');
          } else if (err.code === 'auth/user-not-found') {
            setError('A felhasználó nem található.');
          } else {
            setError(`Hiba történt az email megerősítése során: ${err.message}`);
          }
          setLoading(false);
        });
    }
  }, [searchParams, setSearchParams, oobCode, navigate]);

  if (loading) {
    return (
      <AuthStage>
        <StatusCard>
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-[0_0_32px_rgba(138,43,226,0.24)]">
            <Mail className="h-7 w-7" />
          </div>
          <div className="mx-auto mb-5 h-12 w-12 rounded-full border-4 border-white/10 border-t-primary animate-spin" />
          <p className="text-sm font-black uppercase tracking-[0.28em] text-gray-400">Email megerősítése...</p>
        </StatusCard>
      </AuthStage>
    );
  }

  if (error) {
    return (
      <AuthStage>
        <StatusCard>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/30 mb-6 shadow-[0_0_32px_rgba(239,68,68,0.16)]">
            <XCircle className="w-10 h-10 text-red-400" />
          </div>
          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-red-300">Verification</p>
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

  if (success) {
    return (
      <AuthStage>
        <StatusCard>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-green-500/10 border border-green-500/30 mb-6 animate-scale-check shadow-[0_0_32px_rgba(16,185,129,0.16)]">
            <CheckCircle2 className="w-10 h-10 text-green-400" />
          </div>
          <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-primary">LudusGen</p>
          <h2 className="text-3xl font-black italic tracking-tighter text-white mb-3">
            Email megerősítve!
          </h2>
          <p className="text-gray-400 font-bold leading-relaxed mb-2">
            Az email címed sikeresen megerősítettük.
          </p>
          <p className="text-xs font-black uppercase tracking-widest text-gray-500 inline-flex items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Átirányítás a főoldalra...
          </p>
        </StatusCard>
      </AuthStage>
    );
  }

  return null;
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
