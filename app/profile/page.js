"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useToast } from "@/contexts/ToastContext";
import AuthModal from "@/components/auth/AuthModal";

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, logout, refreshUser } = useAuth();
  const { user, updateProfile, changePassword, addAddress, removeAddress } = useMyProfile();
  const { showToast } = useToast();
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [newAddress, setNewAddress] = useState({ label: "Home", line1: "", line2: "", city: "", postalCode: "", phone: "" });
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0c0c0c] flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-white tit text-lg mb-4">Sign in or create an account</p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-6 py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider"
          >
            Sign In / Register
          </button>
        </div>
        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onSuccess={() => {
              setShowAuthModal(false);
              refreshUser();
            }}
          />
        )}
      </div>
    );
  }

  if (!user) {
    return <div className="min-h-screen bg-[#0c0c0c]" />;
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), phone: phone.trim() });
      showToast({ title: "Profile updated", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't update profile", description: err.message, tone: "error" });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setIsSavingPassword(true);
    try {
      await changePassword({ currentPassword, newPassword });
      showToast({ title: "Password changed", tone: "success" });
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      showToast({ title: "Couldn't change password", description: err.message, tone: "error" });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setIsAddingAddress(true);
    try {
      await addAddress(newAddress);
      showToast({ title: "Address added", tone: "success" });
      setNewAddress({ label: "Home", line1: "", line2: "", city: "", postalCode: "", phone: "" });
      setShowAddressForm(false);
    } catch (err) {
      showToast({ title: "Couldn't add address", description: err.message, tone: "error" });
    } finally {
      setIsAddingAddress(false);
    }
  };

  const handleRemoveAddress = async (addressId) => {
    try {
      await removeAddress(addressId);
      showToast({ title: "Address removed", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't remove address", description: err.message, tone: "error" });
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const inputCls =
    "mt-1.5 w-full bg-zinc-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[#d4b38a]/50 transition-colors";
  const labelCls = "text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-sans";

  return (
    <div className="min-h-screen bg-[#0c0c0c] pb-16">
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 flex items-center justify-center rounded-full border border-white/10 text-zinc-400 hover:text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <p className="text-[10px] text-[#d4b38a] uppercase tracking-[0.3em] font-sans">Moon Coffee</p>
          <h1 className="tit text-white text-xl">My Profile</h1>
        </div>
      </header>

      <div className="px-4 space-y-6">
        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => router.push("/orders")}
            className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 text-left hover:border-[#d4b38a]/30 transition-colors"
          >
            <p className="text-white text-sm tit">My Orders</p>
            <p className="text-zinc-500 text-xs mt-0.5">Track & review</p>
          </button>
          <button
            onClick={() => router.push("/favorites")}
            className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 text-left hover:border-[#d4b38a]/30 transition-colors"
          >
            <p className="text-white text-sm tit">Favorites</p>
            <p className="text-zinc-500 text-xs mt-0.5">Saved drinks</p>
          </button>
        </div>

        {/* Profile info */}
        <form onSubmit={handleSaveProfile} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 space-y-3">
          <p className="text-[#d4b38a] text-xs font-sans uppercase tracking-wider mb-1">Account Info</p>
          <div>
            <label className={labelCls}>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input value={user.email} disabled className={`${inputCls} opacity-50 cursor-not-allowed`} />
          </div>
          <button
            type="submit"
            disabled={isSavingProfile}
            className="w-full py-2.5 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider disabled:opacity-60"
          >
            {isSavingProfile ? "Saving..." : "Save Changes"}
          </button>
        </form>

        {/* Change password */}
        <form onSubmit={handleChangePassword} className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 space-y-3">
          <p className="text-[#d4b38a] text-xs font-sans uppercase tracking-wider mb-1">Change Password</p>
          <div>
            <label className={labelCls}>Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={isSavingPassword}
            className="w-full py-2.5 rounded-full border border-[#d4b38a]/50 text-[#d4b38a] text-xs font-sans uppercase tracking-wider hover:bg-[#d4b38a]/10 transition-colors disabled:opacity-60"
          >
            {isSavingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>

        {/* Addresses */}
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[#d4b38a] text-xs font-sans uppercase tracking-wider">Saved Addresses</p>
            <button
              onClick={() => setShowAddressForm((v) => !v)}
              className="text-[#d4b38a] text-[10px] font-sans uppercase tracking-wider"
            >
              {showAddressForm ? "Cancel" : "+ Add"}
            </button>
          </div>

          {(user.addresses || []).length === 0 && !showAddressForm && (
            <p className="text-zinc-500 text-xs">No saved addresses yet.</p>
          )}

          {(user.addresses || []).map((addr) => (
            <div key={addr._id} className="flex items-start justify-between rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
              <div>
                <p className="text-white text-xs font-sans">{addr.label || "Address"}</p>
                <p className="text-zinc-500 text-xs mt-0.5">
                  {addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}, {addr.city}
                </p>
              </div>
              <button
                onClick={() => handleRemoveAddress(addr._id)}
                className="text-zinc-500 text-xs hover:text-red-400 transition-colors"
              >
                Remove
              </button>
            </div>
          ))}

          {showAddressForm && (
            <form onSubmit={handleAddAddress} className="space-y-2 pt-2 border-t border-white/5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Label (Home, Work...)"
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
                <input
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  required
                  className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
              </div>
              <input
                placeholder="Address line 1"
                value={newAddress.line1}
                onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                required
                className="w-full bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
              />
              <input
                placeholder="Address line 2 (optional)"
                value={newAddress.line2}
                onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })}
                className="w-full bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Postal code"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                  className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
                <input
                  placeholder="Phone (optional)"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="bg-zinc-900/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-[#d4b38a]/50"
                />
              </div>
              <button
                type="submit"
                disabled={isAddingAddress}
                className="w-full py-2 rounded-full bg-[#d4b38a] text-[#0c0c0c] text-xs font-sans uppercase tracking-wider disabled:opacity-60"
              >
                {isAddingAddress ? "Adding..." : "Save Address"}
              </button>
            </form>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="w-full py-3 rounded-full border border-red-500/30 text-red-300 text-xs font-sans uppercase tracking-wider hover:bg-red-500/10 transition-colors"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
