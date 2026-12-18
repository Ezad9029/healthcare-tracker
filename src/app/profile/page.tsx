"use client";

import { signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import Link from "next/link";
import {
  FiCalendar,
  FiActivity,
  FiUser,
  FiShield,
  FiLock,
  FiMail,
  FiEye,
  FiEyeOff,
  FiArrowUpRight,
  FiCheck,
} from "react-icons/fi";
import styles from "./profile.module.css";

interface Profile {
  id: string;
  name: string | null;
  email: string;
  role: string;
  specialty: string | null;
  createdAt: string;
  _count: { appointments: number; healthChecks: number };
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"profile" | "password" | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch("/api/profile");
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setName(data.name || "");
        setEmail(data.email);
      } else setLoadError(true);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const toggleMenu = () => {
    if (window.innerWidth > 1024) setIsCollapsed(!isCollapsed);
    else setIsMenuOpen(!isMenuOpen);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving("profile");
    setMsg({ type: "", text: "" });

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      if (res.ok) {
        const updated = await res.json();
        setProfile(updated);
        setName(updated.name || "");
        setEmail(updated.email);
        setMsg({ type: "success", text: "Profile updated successfully!" });
      } else {
        const data = await res.json();
        setMsg({ type: "error", text: data.error || "Failed to update" });
      }
    } catch {
      setMsg({ type: "error", text: "Something went wrong" });
    } finally {
      setSaving(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving("password");
    setPasswordError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json();
        setPasswordError(
          data.details?.[0]?.message ||
            data.error ||
            "Could not change password.",
        );
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      await signOut({ redirectTo: "/login" });
    } catch {
      setPasswordError(
        "Could not confirm the password change. Please try signing in again.",
      );
    } finally {
      setSaving(null);
    }
  };

  if (status === "loading" || loading)
    return (
      <div className="loading_page" role="status">
        <div className="spinner" />
        Loading profile…
      </div>
    );
  if (!session) return null;
  if (loadError || !profile)
    return (
      <div className="loading_page" role="alert">
        Could not load your profile.{" "}
        <button className="cancel_btn" onClick={fetchProfile}>
          Retry
        </button>
      </div>
    );

  const initials = (profile.name?.trim() || profile.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const changed =
    name.trim() !== (profile.name ?? "") || email.trim() !== profile.email;
  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="app_layout">
      <Sidebar
        onClose={() => setIsMenuOpen(false)}
        isOpen={isMenuOpen}
        isCollapsed={isCollapsed}
      />
      <div
        className={isCollapsed ? "main_area sidebar_collapsed" : "main_area"}
      >
        <Header
          isMenuOpen={isMenuOpen}
          isCollapsed={isCollapsed}
          toggleMenu={toggleMenu}
        />
        <main className="main_content">
          <div className={styles.page}>
            <section className={styles.summary} aria-label="Account overview">
              <div className={styles.cover} />
              <div className={styles.overview}>
                <div className={styles.avatar} aria-hidden="true">
                  {initials}
                </div>
                <div className={styles.identity}>
                  <div className={styles.name}>
                    <h2>{profile.name || profile.email}</h2>
                    <span>
                      {profile.role === "user" ? "Patient" : profile.role}
                    </span>
                  </div>
                  {profile.specialty && <p>{profile.specialty}</p>}
                  <p>Member since {memberSince}</p>
                </div>
                <div className={styles.metrics}>
                  <Link href="/dashboard/appointments">
                    <FiCalendar />
                    <strong>{profile._count.appointments}</strong>
                    <span>Appointments</span>
                    <FiArrowUpRight />
                  </Link>
                  <Link href="/dashboard/history">
                    <FiActivity />
                    <strong>{profile._count.healthChecks}</strong>
                    <span>Health checks</span>
                    <FiArrowUpRight />
                  </Link>
                </div>
              </div>
            </section>
            <form className={styles.panel} onSubmit={handleSaveProfile}>
              <h2>
                <FiUser />
                Personal details
              </h2>
              <label htmlFor="profile-name">Full name</label>
              <div className={styles.field}>
                <FiUser />
                <input
                  id="profile-name"
                  required
                  autoComplete="name"
                  value={name}
                  disabled={saving === "profile"}
                  onChange={(e) => {
                    setName(e.target.value);
                    setMsg({ type: "", text: "" });
                  }}
                />
              </div>
              <label htmlFor="profile-email">Email address</label>
              <div className={styles.field}>
                <FiMail />
                <input
                  id="profile-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  disabled={saving === "profile"}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setMsg({ type: "", text: "" });
                  }}
                />
              </div>
              <p className={styles.hint}>Use this email address to sign in.</p>
              {msg.text && (
                <p
                  role="status"
                  className={
                    msg.type === "success" ? styles.success : styles.error
                  }
                >
                  {msg.text}
                </p>
              )}
              <div className={styles.actions}>
                {changed && (
                  <button
                    type="button"
                    disabled={!!saving}
                    onClick={() => {
                      setName(profile.name || "");
                      setEmail(profile.email);
                      setMsg({ type: "", text: "" });
                    }}
                  >
                    Discard
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!!saving || !changed || !name.trim()}
                >
                  <FiCheck />
                  {saving === "profile" ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
            <form className={styles.panel} onSubmit={handleChangePassword}>
              <h2>
                <FiShield />
                Password &amp; security
              </h2>
              <PasswordField
                label="Current password"
                value={currentPassword}
                onChange={setCurrentPassword}
                disabled={!!saving}
              />
              <PasswordField
                label="New password"
                value={newPassword}
                onChange={setNewPassword}
                disabled={!!saving}
                isNew
              />
              <p id="password-hint" className={styles.hint}>
                Use at least 12 characters. Changing your password signs you out
                on all devices.
              </p>
              {passwordError && (
                <p className={styles.error} role="alert">
                  {passwordError}
                </p>
              )}
              <div className={styles.actions}>
                <button type="submit" disabled={!!saving}>
                  <FiLock />
                  {saving === "password" ? "Updating…" : "Change password"}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  disabled,
  isNew = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  isNew?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const id = isNew ? "new-password" : "current-password";
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className={styles.field}>
        <FiLock />
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={id}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          required
          minLength={isNew ? 12 : undefined}
          aria-describedby={isNew ? "password-hint" : undefined}
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
    </>
  );
}
