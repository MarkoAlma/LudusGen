import { useState, useEffect, useContext, useRef } from "react";
import { Calendar, Shield, Edit2, Save, X, Lock, Sparkles, ChevronLeft, Camera, Upload, Zap, Key, AlertTriangle } from "lucide-react";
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
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [disable2FACode, setDisable2FACode] = useState("");
  const [disable2FALoading, setDisable2FALoading] = useState(false);
  const [disable2FAError, setDisable2FAError] = useState(null);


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

  const closeDisable2FAModal = () => {
    if (disable2FALoading) return;
    setShowDisable2FA(false);
    setDisable2FACode("");
    setDisable2FAError(null);
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();

    if (disable2FACode.length !== 6) {
      setDisable2FAError("Enter the 6-digit authenticator code.");
      return;
    }

    try {
      setDisable2FALoading(true);
      setDisable2FAError(null);

      if (!auth.currentUser) {
        throw new Error("Your auth session is not ready. Please refresh and try again.");
      }

      const token = await auth.currentUser.getIdToken();
      const res = await axios.post(
        `${API_BASE}/api/disable-2fa`,
        { code: disable2FACode },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        await refresh2FAStatus();
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
        closeDisable2FAModal();
      }
    } catch (err) {
      setDisable2FAError(err.response?.data?.message || err.message || "Could not turn off 2FA.");
      setDisable2FACode("");
    } finally {
      setDisable2FALoading(false);
    }
  };

  if (!user) return null;
  const createdDate = user.createdAt?._seconds
    ? new Date(user.createdAt._seconds * 1000).toLocaleDateString("en-US")
    : "Unknown";
  const securityState = is2FAEnabled ? "Protected" : "Needs attention";

  return (
    <PageTransition>
      <div className="relative min-h-screen overflow-hidden bg-[#03000a] px-4 pb-24 text-white md:px-6 lg:px-8">
        {/* Cinematic Backgrounds */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <img
            src={settings_bg}
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.08] saturate-150"
            alt=""
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#03000a] via-[#03000a]/80 to-[#03000a]" />
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)", backgroundSize: "120px 120px", maskImage: "radial-gradient(circle at center, black, transparent 82%)" }} />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.14),transparent_28%),linear-gradient(135deg,rgba(138,43,226,0.08),transparent_42%,rgba(0,229,255,0.06)_76%,transparent)]" />
          <div className="absolute top-[-12%] left-[-10%] w-[45vw] h-[45vw] rounded-full bg-primary/25 blur-[140px]" />
          <div className="absolute bottom-[-14%] right-[-12%] w-[44vw] h-[44vw] rounded-full bg-secondary/15 blur-[140px]" />
          <div className="absolute top-[32%] left-[42%] w-[32vw] h-[32vw] rounded-full bg-accent/10 blur-[140px]" />
          <div className="absolute left-1/2 top-[-18%] h-[38rem] w-[38rem] -translate-x-1/2 rounded-full border border-white/[0.05] opacity-40" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl pt-14 md:pt-18">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-[linear-gradient(180deg,rgba(15,15,20,0.86),rgba(7,7,12,0.72))] px-5 py-6 shadow-[0_30px_120px_rgba(0,0,0,0.45),0_0_80px_rgba(138,43,226,0.08)] backdrop-blur-2xl sm:px-7 sm:py-8 md:px-10 md:py-10">
            <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.04),transparent_22%,transparent_72%,rgba(255,255,255,0.03))]" />
            <div className="absolute -right-24 top-8 h-64 w-64 rounded-full bg-primary/12 blur-[110px]" />
            <div className="absolute bottom-[-5rem] left-[-3rem] h-56 w-56 rounded-full bg-secondary/10 blur-[100px]" />
            <div className="pointer-events-none absolute left-5 top-4 text-[clamp(4rem,16vw,10rem)] font-black italic tracking-tighter text-white/[0.035]">
              Account
            </div>

            <div className="relative z-10">
              {/* Header */}
              <div className="mb-12 flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
                <div>
                  <button
                    onClick={() => navigate("/")}
                    className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 text-[10px] font-black uppercase tracking-[0.3em] text-gray-300 transition-all hover:border-primary/50 hover:bg-primary/10 hover:text-white cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> Back to hub
                  </button>
                  <p className="mb-3 text-[10px] font-black uppercase tracking-[0.4em] text-primary">Account control</p>
                  <h1 className="mb-3 text-5xl font-black italic leading-none tracking-tighter text-gradient-primary md:text-6xl">Settings.</h1>
                  <h2 className="max-w-2xl text-sm font-bold leading-relaxed text-gray-400 md:text-base">Personalized experience, profile polish, and security controls in one place.</h2>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <div className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-gray-300">
                      Member since {createdDate}
                    </div>
                    <div className={`rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[0.24em] ${is2FAEnabled ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-amber-400/30 bg-amber-400/10 text-amber-200"}`}>
                      {securityState}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row xl:min-w-[21rem] xl:justify-end">


                  {!editMode ? (
                    <Button variant="primary" onClick={() => setEditMode(true)} className="cursor-pointer self-stretch">
                      <Edit2 className="w-4 h-4 mr-2" /> Edit Profile
                    </Button>
                  ) : (
                    <div className="flex flex-col gap-3 self-stretch">
                      <Button variant="subtle" onClick={handleCancel} className="cursor-pointer">Cancel</Button>
                      <Button variant="primary" onClick={handleSave} loading={loading} className="cursor-pointer">Save</Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Main Area */}
                <div className="space-y-8 lg:col-span-8">
                  {/* Profile Card */}
                  <div className="glass-panel group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.22)] transition-transform duration-500 hover:-translate-y-0.5 md:rounded-[2.5rem] md:p-8">
                    <div className="absolute -right-10 top-10 h-28 w-28 rounded-full bg-primary/10 blur-[70px]" />
                    <div className="absolute -left-8 bottom-4 h-24 w-24 rounded-full bg-secondary/10 blur-[60px]" />
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
                    <div className="flex flex-col md:flex-row items-center gap-8">
                      <div
                        className="relative group cursor-pointer"
                        onClick={() => setShowProfileModal(true)}
                      >
                        <div className="w-32 h-32 rounded-[2rem] border border-white/10 bg-white/[0.04] p-1 shadow-[0_0_36px_rgba(138,43,226,0.18)] group-hover:border-primary/60 transition-all">
                          <img
                            src={user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`}
                            alt="Profile"
                            className="w-full h-full object-cover rounded-[1.75rem]"
                          />
                        </div>
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-[2rem] opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <Camera className="w-6 h-6 text-white" />
                        </div>
                      </div>

                      <div className="flex-1 text-center md:text-left">
                        <h2 className="text-2xl md:text-3xl font-black italic tracking-tighter text-white mb-1">{user.displayName || "Ludus Genius"}</h2>
                        <p className="text-sm text-gray-400 font-bold mb-4">{user.email}</p>
                        <div className="flex flex-wrap justify-center md:justify-start gap-2">
                          <Badge variant="purple">{user.accountType || "Standard"}</Badge>
                          {is2FAEnabled && <Badge variant="success">2FA Active</Badge>}
                        </div>
                      </div>
                    </div>

                    <div className="mt-12 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                        <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4">Bio</label>
                        <textarea
                          name="bio"
                          value={formData.bio}
                          onChange={handleChange}
                          disabled={!editMode}
                          className="w-full bg-white/[0.04] border border-white/10 rounded-3xl p-6 text-sm font-bold text-white placeholder:text-gray-600 hover:border-white/20 focus:outline-none focus:border-primary/50 focus:bg-white/[0.03] transition-all min-h-[120px] resize-none disabled:opacity-50 disabled:hover:border-white/10"
                          placeholder="Tell us about yourself..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Security Card */}
                  <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.22)] md:rounded-[2.5rem] md:p-8">
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
                    <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-secondary/10 blur-[90px]" />
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-[0_0_24px_rgba(138,43,226,0.18)]">
                        <Shield className="w-5 h-5" />
                      </div>
                      <h3 className="text-2xl font-black italic tracking-tighter">Security Center.</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="rounded-3xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-6 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                        <div className="flex items-center justify-between mb-4">
                          <Lock className="w-4 h-4 text-primary" />
                          <Badge variant="subtle">Password</Badge>
                        </div>
                        <p className="text-sm font-bold text-white mb-1">Update Password</p>
                        <p className="text-[10px] text-gray-500 mb-6 font-bold leading-relaxed">Recommended to update at least every 6 months.</p>
                        <Button variant="subtle" size="sm" onClick={handleUpdatePW} className="w-full cursor-pointer">Open</Button>
                      </div>

                      <div className="rounded-3xl border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))] p-6 transition-all hover:border-primary/30 hover:bg-white/[0.05]">
                        <div className="flex items-center justify-between mb-4">
                          <Shield className="w-4 h-4 text-primary" />
                          <Badge variant={is2FAEnabled ? "success" : "error"}>{is2FAEnabled ? "Protected" : "Vulnerable"}</Badge>
                        </div>
                        <p className="text-sm font-bold text-white mb-1">Two-Factor Authentication</p>
                        <p className="text-[10px] text-gray-500 mb-6 font-bold leading-relaxed">An extra layer of security for your account.</p>
                        {!is2FAEnabled ? (
                          <Button variant="primary" size="sm" onClick={() => setShow2FA(true)} className="w-full cursor-pointer">Set Up</Button>
                        ) : (
                          <Button variant="danger" size="sm" onClick={() => setShowDisable2FA(true)} className="w-full cursor-pointer">Turn Off</Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-6 lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
                  <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:rounded-[2.5rem]">
                    <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-white/[0.05] blur-[65px]" />
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 mb-6 px-2">Account Info</h4>
                    <div className="space-y-4">
                      <InfoRow label="Created" value={createdDate} icon={Calendar} />
                      <InfoRow label="Profile Type" value={user.accountType || "Standard"} icon={Sparkles} color="text-primary" />
                      <InfoRow label="Unique ID" value={user.uid?.substring(0, 10) + "..."} icon={Shield} />
                    </div>
                  </div>

                  {/* Credits Card addition */}
                  <div className="glass-panel relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.18)] md:rounded-[2.5rem]">
                    <div className="absolute bottom-[-2rem] right-[-1rem] h-32 w-32 rounded-full bg-accent/10 blur-[80px]" />
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-[0_0_24px_rgba(138,43,226,0.18)]">
                        <Zap className="w-5 h-5" />
                      </div>
                      <h3 className="text-2xl font-black italic tracking-tighter">Credits.</h3>
                    </div>

                    <div className="mb-4 flex items-center justify-between rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(138,43,226,0.10),rgba(255,255,255,0.03))] p-5">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1">Current</p>
                        <p className="font-black text-white text-3xl italic tracking-tighter">
                          {(user.credits ?? 0).toLocaleString("en-US")}
                          <span className="text-primary text-sm ml-1 not-italic tracking-normal">cr</span>
                        </p>
                      </div>
                      <Zap className="w-6 h-6 text-primary" />
                    </div>

                    <Button variant="primary" onClick={() => setShowCreditTopup(true)} className="w-full cursor-pointer">
                      Top up credits
                    </Button>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        <UpdatePassword isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} />
        <Enable2FA isOpen={show2FA} onClose={() => { setShow2FA(false); refresh2FAStatus(); }} />

        <Modal isOpen={showDisable2FA} onClose={closeDisable2FAModal}>
          <form onSubmit={handleDisable2FA} className="relative overflow-hidden bg-[#111111]">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-400/70 to-transparent" />
            <div className="p-6 md:p-8">
              <div className="mb-7 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-[10px] font-black uppercase tracking-[0.35em] text-red-300">Security</p>
                  <h3 className="text-2xl font-black italic tracking-tighter text-white">Turn off 2FA.</h3>
                  <p className="mt-2 text-sm font-bold leading-relaxed text-gray-500">
                    Enter your current authenticator code to confirm this change.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeDisable2FAModal}
                  disabled={disable2FALoading}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-300" />
                  <p className="text-xs font-bold leading-relaxed text-red-100/80">
                    Your account will no longer ask for a second factor at sign-in.
                  </p>
                </div>
              </div>

              <label className="mb-2 ml-4 block text-[10px] font-black uppercase tracking-widest text-gray-500">
                Authenticator code
              </label>
              <div className="relative">
                <Key className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-600" />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={disable2FACode}
                  onChange={(e) => {
                    setDisable2FACode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setDisable2FAError(null);
                  }}
                  placeholder="123456"
                  maxLength={6}
                  autoComplete="one-time-code"
                  disabled={disable2FALoading}
                  className={`h-12 w-full rounded-2xl border bg-white/[0.04] pl-12 pr-4 text-center text-xl font-black tracking-widest text-white placeholder:text-gray-600 transition-all focus:bg-white/[0.03] focus:outline-none disabled:opacity-50 ${disable2FAError ? "border-red-500/60" : "border-white/10 hover:border-white/20 focus:border-primary/50"
                    }`}
                />
              </div>

              {disable2FAError && (
                <div className="mt-3 flex items-center gap-2 text-xs font-bold text-red-300">
                  <X className="h-3.5 w-3.5" />
                  <span>{disable2FAError}</span>
                </div>
              )}

              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Button
                  variant="subtle"
                  onClick={closeDisable2FAModal}
                  disabled={disable2FALoading}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  loading={disable2FALoading}
                  disabled={disable2FACode.length !== 6}
                  className="cursor-pointer"
                >
                  Turn Off
                </Button>
              </div>
            </div>
          </form>
        </Modal>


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
                <button
                  onClick={() => setShowProfileModal(false)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-gray-400 transition-all hover:border-white/20 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-40 h-40 rounded-[2rem] border border-primary/30 bg-white/[0.04] p-1 overflow-hidden mb-8 shadow-[0_0_40px_rgba(138,43,226,0.2)]">
                  <img src={imagePreview || user.profilePicture || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`} className="w-full h-full object-cover" alt="Preview" />
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                  <Button variant="subtle" onClick={() => fileInputRef.current.click()} className="cursor-pointer">
                    <Upload className="w-4 h-4" /> Choose
                  </Button>
                  <Button variant="primary" onClick={handleUploadProfilePicture} loading={uploadingImage} className="cursor-pointer">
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
