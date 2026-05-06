import { useState, useEffect, useContext, useRef } from "react";
import { motion } from "framer-motion";
import { Calendar, Shield, Edit2, Save, X, Lock, Sparkles, ChevronLeft, Camera, Upload, Zap } from "lucide-react";
import { MyUserContext } from "../context/MyUserProvider";
import { useNavigate } from "react-router-dom";
import Enable2FA from "../components/Enable2FA";
import axios from "axios";
import { API_BASE } from "../api/client";
import UpdatePassword from "../components/UpdatePassword";
import { auth } from "../firebase/firebaseApp";

// UI Components
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import PageTransition from "../components/layout/PageTransition";

import settings_bg from "../assets/backgrounds/settings_bg.png";

const MotionButton = motion.button;

export default function Settings() {
  const { user, updateUser, is2FAEnabled, refresh2FAStatus, setShowCreditTopup } = useContext(MyUserContext);
  const navigate = useNavigate();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const fileInputRef = useRef(null);

  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [, setSuccess] = useState(false);
  const [, setError] = useState(null);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const [show2FA, setShow2FA] = useState(false);
  const [, setShowDisable2FA] = useState(false);


  const [formData, setFormData] = useState({ name: "", displayName: "", email: "", bio: "" });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        displayName: user.displayName || "",
        email: user.email || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  const handleUpdatePW = () => setShowPasswordModal(true);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "email") return;
    setFormData({ ...formData, [name]: value });
    setError(null);
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await auth.currentUser.getIdToken();
      const res = await axios.post(`${API_BASE}/api/update-profile`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        updateUser(formData);
        setSuccess(true);
        setEditMode(false);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Error saving profile");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({ name: user.name || "", displayName: user.displayName || "", email: user.email || "", bio: user.bio || "" });
    setEditMode(false);
    setError(null);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUploadProfilePicture = async () => {
    if (!selectedFile) return;
    try {
      setUploadingImage(true);
      const token = await auth.currentUser.getIdToken();
      const fd = new FormData();
      fd.append("profilePicture", selectedFile);
      const res = await axios.post(`${API_BASE}/api/upload-profile-picture`, fd, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
      });
      if (res.data.success) {
        updateUser({ profilePicture: res.data.profilePictureUrl });
        setShowProfileModal(false);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch {
      setError("Upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  if (!user) return null;
  const createdDate = user.createdAt?._seconds
    ? new Date(user.createdAt._seconds * 1000).toLocaleDateString("en-US")
    : "Unknown";
  const securityState = is2FAEnabled ? "Protected" : "2FA Missing";
  const securityStateClass = is2FAEnabled
    ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200 shadow-[0_0_22px_rgba(16,185,129,0.10)]"
    : "border-amber-400/35 bg-amber-400/10 text-amber-100 shadow-[0_0_22px_rgba(245,158,11,0.12)]";
  const primaryActionClass = "w-full min-h-11 rounded-[1.15rem] !border-primary/60 !bg-[linear-gradient(135deg,rgba(138,43,226,0.98),rgba(255,0,127,0.52)_58%,rgba(0,229,255,0.25))] !shadow-[0_0_30px_rgba(138,43,226,0.30),0_0_18px_rgba(0,229,255,0.10),inset_0_1px_0_rgba(255,255,255,0.26)] hover:!border-secondary/45 hover:!shadow-[0_0_40px_rgba(138,43,226,0.42),0_0_26px_rgba(0,229,255,0.16),inset_0_1px_0_rgba(255,255,255,0.34)]";
  const subtleActionClass = "w-full min-h-11 rounded-[1.15rem] !border-white/10 !bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.045))] !text-white/85 !shadow-[0_0_18px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.14)] hover:!border-white/25 hover:!bg-white/[0.12] hover:!text-white hover:!shadow-[0_0_24px_rgba(255,255,255,0.10),inset_0_1px_0_rgba(255,255,255,0.20)]";
  const dangerActionClass = "w-full min-h-11 rounded-[1.15rem] !border-red-400/35 !bg-[linear-gradient(180deg,rgba(239,68,68,0.26),rgba(127,29,29,0.18))] !text-red-100 !shadow-[0_0_24px_rgba(239,68,68,0.20),inset_0_1px_0_rgba(255,255,255,0.14)] hover:!border-red-300/55 hover:!bg-red-500/[0.28] hover:!text-white hover:!shadow-[0_0_32px_rgba(239,68,68,0.32),inset_0_1px_0_rgba(255,255,255,0.20)]";

  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-hidden bg-[#03000a] px-4 pb-24 text-white md:px-6 lg:px-8">
        {/* Cinematic Backgrounds */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <img 
            src={settings_bg} 
            className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-[0.05] saturate-125" 
            alt="" 
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.10),transparent_26%),linear-gradient(180deg,rgba(3,0,10,0.84),rgba(3,0,10,0.94)_34%,#03000a)]" />
          <div className="absolute top-[-14%] left-[-10%] h-[42vw] w-[42vw] rounded-full bg-primary/18 blur-[140px]" />
          <div className="absolute bottom-[-18%] right-[-12%] h-[34vw] w-[34vw] rounded-full bg-white/[0.05] blur-[150px]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/[0.03] to-transparent" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl pt-14 md:pt-18">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(12,12,18,0.78),rgba(9,9,14,0.62))] px-6 py-7 shadow-[0_24px_80px_rgba(0,0,0,0.22)] backdrop-blur-xl md:px-8 md:py-8">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
            <div className="absolute right-[-4rem] top-[-3rem] h-44 w-44 rounded-full bg-primary/12 blur-[110px]" />
            <div className="absolute left-[-3rem] bottom-[-4rem] h-36 w-36 rounded-full bg-white/[0.05] blur-[110px]" />

            <div className="relative z-10">
              <MotionButton
                type="button"
                onClick={() => navigate("/")}
                whileTap={{ scale: 0.97 }}
                className="group mb-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.09),rgba(255,255,255,0.035))] px-4 text-[10px] font-black uppercase tracking-[0.3em] text-gray-300 shadow-[0_0_22px_rgba(138,43,226,0.08),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 hover:text-white hover:shadow-[0_0_28px_rgba(138,43,226,0.18)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03000a]"
              >
                <ChevronLeft className="w-4 h-4" /> Back to hub
              </MotionButton>

              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.38em] text-gray-500">Profile & Security</p>
              <h1 className="mb-2 inline-block overflow-visible pb-1 text-4xl font-black italic leading-[1.08] tracking-tighter text-gradient md:text-5xl">Settings</h1>
              <p className="max-w-2xl text-sm font-bold leading-relaxed text-gray-400 md:text-base">
                Keep your profile clean, your security tight, and your account details exactly where you expect them.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <div className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-gray-300">
                  Member since {createdDate}
                </div>
                <div className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] ${securityStateClass}`}>
                  {securityState}
                </div>
              </div>

              <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/[0.04] p-5 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <MotionButton
                      type="button"
                      onClick={() => setShowProfileModal(true)}
                      whileTap={{ scale: 0.97 }}
                      className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-[1.4rem] border border-white/10 bg-white/[0.04] p-1 transition-all hover:border-primary/50"
                    >
                      <img
                        src={user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`}
                        alt="Profile"
                        className="h-full w-full rounded-[1.1rem] object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                        <Camera className="h-4 w-4 text-white" />
                      </div>
                    </MotionButton>

                    <div className="min-w-0 flex-1">
                      <p className="text-2xl font-black italic tracking-tighter text-white">{user.displayName || "Ludus Genius"}</p>
                      <p className="mt-1 truncate text-sm font-bold text-gray-400">{user.email}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge variant="purple">{user.accountType || "Standard"}</Badge>
                        {is2FAEnabled && <Badge variant="success">2FA Active</Badge>}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
                    {!editMode ? (
                      <Button variant="primary" onClick={() => setEditMode(true)} className={primaryActionClass}>
                        <Edit2 className="h-4 w-4" /> Edit Profile
                      </Button>
                    ) : (
                      <>
                        <Button variant="subtle" onClick={handleCancel} className={subtleActionClass}>
                          <X className="h-4 w-4" /> Cancel
                        </Button>
                        <Button variant="primary" onClick={handleSave} loading={loading} className={primaryActionClass}>
                          <Save className="h-4 w-4" /> Save Changes
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-8">
              <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:rounded-[2.5rem] md:p-8">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                <div className="absolute left-0 top-0 h-32 w-32 rounded-full bg-white/[0.04] blur-[80px]" />

                <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="mb-2 text-[10px] font-black uppercase tracking-[0.32em] text-gray-500">Identity</p>
                    <h3 className="text-2xl font-black italic tracking-tighter text-white">Profile Details</h3>
                    <p className="mt-2 text-sm font-bold leading-relaxed text-gray-400">Set how your account appears across LudusGen.</p>
                  </div>
                  <MotionButton
                    type="button"
                    onClick={() => setShowProfileModal(true)}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex min-h-11 items-center gap-3 self-start rounded-full border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.04))] px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-gray-300 shadow-[0_0_20px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.12)] transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-white/[0.09] hover:text-white hover:shadow-[0_0_26px_rgba(138,43,226,0.16)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#03000a] sm:self-center"
                  >
                    <div className="h-9 w-9 overflow-hidden rounded-full border border-white/10">
                      <img
                        src={user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    Update Avatar
                  </MotionButton>
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
                  <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left lg:pr-8 lg:border-r lg:border-white/6">
                    <MotionButton
                      type="button"
                      onClick={() => setShowProfileModal(true)}
                      whileTap={{ scale: 0.97 }}
                      className="group relative"
                    >
                      <div className="h-32 w-32 rounded-[2rem] border border-white/10 bg-white/[0.04] p-1 shadow-[0_0_36px_rgba(138,43,226,0.16)] transition-all group-hover:border-primary/60">
                        <img
                          src={user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`}
                          alt="Profile"
                          className="h-full w-full rounded-[1.75rem] object-cover"
                        />
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center rounded-[2rem] bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                        <Camera className="h-5 w-5 text-white" />
                      </div>
                    </MotionButton>

                    <div className="space-y-2">
                      <p className="text-2xl font-black italic tracking-tighter text-white">{user.displayName || "Ludus Genius"}</p>
                      <p className="text-sm font-bold text-gray-400">{user.email}</p>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                      <Badge variant="purple">{user.accountType || "Standard"}</Badge>
                      {is2FAEnabled && <Badge variant="success">2FA Active</Badge>}
                    </div>

                    <div className="w-full rounded-[1.6rem] border border-white/10 bg-white/[0.03] px-4 py-4">
                      <p className="mb-1 text-[10px] font-black uppercase tracking-[0.28em] text-gray-500">Presence</p>
                      <p className="text-sm font-bold leading-relaxed text-gray-300">
                        Your profile card, name, and avatar shape how you appear across the studio and community surfaces.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <SettingsInput 
                        label="Display Name" 
                        name="displayName" 
                        value={formData.displayName} 
                        onChange={handleChange} 
                        disabled={!editMode} 
                      />
                      <SettingsInput 
                        label="Full Name" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleChange} 
                        disabled={!editMode} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="ml-4 text-[10px] font-black uppercase tracking-widest text-gray-500">Bio</label>
                      <textarea
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        disabled={!editMode}
                        className="min-h-[140px] w-full resize-none rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-sm font-bold text-white placeholder:text-gray-600 transition-all hover:border-white/20 focus:bg-white/[0.03] focus:outline-none focus:border-primary/50 disabled:opacity-50 disabled:hover:border-white/10"
                        placeholder="Tell us about yourself..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:rounded-[2.5rem] md:p-8">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                <div className="absolute right-0 top-0 h-36 w-36 rounded-full bg-primary/10 blur-[90px]" />
                <div className="mb-8 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_24px_rgba(138,43,226,0.18)]">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-black uppercase tracking-[0.32em] text-gray-500">Protection</p>
                    <h3 className="text-2xl font-black italic tracking-tighter text-white">Security Center</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="rounded-3xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-6 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                    <div className="mb-4 flex items-center justify-between">
                      <Lock className="h-4 w-4 text-primary" />
                      <Badge variant="subtle">Password</Badge>
                    </div>
                    <p className="mb-1 text-sm font-bold text-white">Update Password</p>
                    <p className="mb-6 text-[10px] font-bold leading-relaxed text-gray-500">Recommended to update at least every 6 months.</p>
                    <Button variant="subtle" size="sm" onClick={handleUpdatePW} className={subtleActionClass}>
                      <Lock className="h-4 w-4" /> Change Password
                    </Button>
                  </div>

                  <div className="rounded-3xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-6 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                    <div className="mb-4 flex items-center justify-between">
                      <Shield className="h-4 w-4 text-primary" />
                      <Badge variant={is2FAEnabled ? "success" : "warning"}>{securityState}</Badge>
                    </div>
                    <p className="mb-1 text-sm font-bold text-white">Two-Factor Authentication</p>
                    <p className="mb-6 text-[10px] font-bold leading-relaxed text-gray-500">
                      {is2FAEnabled ? "One-time code protection is enabled for this account." : "Enable one-time-code verification to complete sign-in protection."}
                    </p>
                    {!is2FAEnabled ? (
                      <Button variant="primary" size="sm" onClick={() => setShow2FA(true)} className={primaryActionClass}>
                        <Shield className="h-4 w-4" /> Enable 2FA
                      </Button>
                    ) : (
                      <Button variant="danger" size="sm" onClick={() => setShowDisable2FA(true)} className={dangerActionClass}>
                        <X className="h-4 w-4" /> Disable 2FA
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
              <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] md:rounded-[2.5rem]">
                <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-primary/[0.08] blur-[65px]" />
                <h4 className="mb-6 px-2 text-[10px] font-black uppercase tracking-[0.24em] text-gray-500">Account Info</h4>
                <div className="space-y-4">
                  <InfoRow label="Created" value={createdDate} icon={Calendar} />
                  <InfoRow label="Profile Type" value={user.accountType || "Standard"} icon={Sparkles} color="text-primary" />
                  <InfoRow label="Unique ID" value={user.uid?.substring(0, 10) + "..."} icon={Shield} />
                </div>
              </div>

              <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.16)] md:rounded-[2.5rem]">
                <div className="absolute bottom-[-2rem] right-[-1rem] h-28 w-28 rounded-full bg-primary/10 blur-[80px]" />
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary shadow-[0_0_24px_rgba(138,43,226,0.18)]">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-black uppercase tracking-[0.32em] text-gray-500">Wallet</p>
                    <h3 className="text-2xl font-black italic tracking-tighter text-white">Credits</h3>
                  </div>
                </div>

                <div className="mb-4 rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(138,43,226,0.08),rgba(255,255,255,0.03))] p-5">
                  <p className="mb-1 text-[10px] font-black uppercase tracking-widest text-gray-500">Current</p>
                  <div className="flex items-end justify-between gap-4">
                    <p className="font-black text-3xl italic tracking-tighter text-white">
                      {(user.credits ?? 0).toLocaleString("en-US")}
                      <span className="ml-1 text-sm tracking-normal text-primary not-italic">cr</span>
                    </p>
                    <Zap className="h-6 w-6 text-primary" />
                  </div>
                </div>

                <Button variant="primary" onClick={() => setShowCreditTopup(true)} className={primaryActionClass}>
                  <Zap className="h-4 w-4" /> Top Up Credits
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        <UpdatePassword isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} />
        <Enable2FA isOpen={show2FA} onClose={() => { setShow2FA(false); refresh2FAStatus();  }} />
        
        
        <Modal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)}>
          <div className="relative overflow-hidden bg-[#111111]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
            <div className="p-6 md:p-8">
              <div className="mb-8 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-[10px] font-black uppercase tracking-[0.35em] text-primary">Avatar</p>
                  <h3 className="text-2xl font-black italic tracking-tighter text-white">Update Profile Picture.</h3>
                  <p className="mt-2 text-sm font-bold leading-relaxed text-gray-500">Choose a new image for your LudusGen profile.</p>
                </div>
                <MotionButton
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] transition-all hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]"
                >
                  <X className="h-4 w-4" />
                </MotionButton>
              </div>
              <div className="flex flex-col items-center">
            <div className="w-40 h-40 rounded-[2rem] border border-primary/30 bg-white/[0.04] p-1 overflow-hidden mb-8 shadow-[0_0_40px_rgba(138,43,226,0.2)]">
              <img src={imagePreview || user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`} className="w-full h-full object-cover" alt="Preview" />
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <Button variant="subtle" onClick={() => fileInputRef.current.click()} className={subtleActionClass}>
                <Upload className="w-4 h-4" /> Choose
              </Button>
              <Button variant="primary" onClick={handleUploadProfilePicture} loading={uploadingImage} className={primaryActionClass}>
                <Save className="w-4 h-4" /> Upload
              </Button>
            </div>
            </div>
            </div>
          </div>
        </Modal>
      </div>
    </PageTransition>
  );
}

function SettingsInput({ label, value, onChange, name, disabled }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">{label}</label>
      <input
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className="w-full bg-white/[0.04] border border-white/10 rounded-2xl h-12 px-6 text-sm font-bold text-white placeholder:text-gray-600 hover:border-white/20 focus:outline-none focus:border-primary/50 focus:bg-white/[0.03] transition-all disabled:opacity-50 disabled:hover:border-white/10"
      />
    </div>
  );
}

function InfoRow({ label, value, icon, color = "text-white" }) {
  const RowIcon = icon;

  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-transparent hover:border-white/10 hover:bg-white/[0.03] transition-colors group cursor-pointer">
      <div className="flex items-center gap-3">
        <RowIcon className="w-3.5 h-3.5 text-gray-600 group-hover:text-primary transition-colors" />
        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">{label}</span>
      </div>
      <span className={`text-xs font-bold text-right ${color}`}>{value}</span>
    </div>
  );
}
