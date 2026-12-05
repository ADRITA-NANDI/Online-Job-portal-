import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../Context/AuthContext";
import { apiFetch } from "../../api";
import { getInitials } from "../../utils/initials";
import {
  Camera,
  Edit,
  MapPin,
  Mail,
  Phone,
  GraduationCap,
  FileText,
  Eye,
  Download,
  MoreVertical,
  Upload,
  UserCog,
  FolderPlus,
  CheckCircle2,
  Circle,
  Sparkles,
} from "lucide-react";

const MAX_DOC_BYTES = 2 * 1024 * 1024;
const MAX_PHOTO_BYTES = 1024 * 1024;
const DOC_EXTENSIONS = ["pdf", "doc", "docx"];
const EMPTY_DOCS = { resume: [], cover: [], other: [] };

const TAB_CONFIG = {
  "CV / Resume": {
    key: "resume",
    title: "My Resumes",
    button: "Upload New CV",
    empty: "No resumes uploaded yet. Upload your CV so employers can find you.",
    Icon: FileText,
  },
  "Cover Letter": {
    key: "cover",
    title: "Cover Letters",
    button: "Upload Cover Letter",
    empty: "No cover letter uploaded yet.",
    Icon: FileText,
  },
  "Additional Documents": {
    key: "other",
    title: "Additional Documents",
    button: "Add Document",
    empty: "No additional documents added yet.",
    Icon: FolderPlus,
  },
};

const TABS = Object.keys(TAB_CONFIG);

const cardStyle = {
  background: "#FFFFFF",
  border: "1px solid #E5E7EB",
  borderRadius: "14px",
  padding: "1.5rem",
};

const primaryBtn = {
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  background: "#2563EB",
  color: "#FFFFFF",
  border: "none",
  padding: "0.55rem 1.1rem",
  borderRadius: "8px",
  fontSize: "0.82rem",
  fontWeight: 600,
  cursor: "pointer",
};

const outlineBtn = {
  display: "flex",
  alignItems: "center",
  gap: "0.4rem",
  background: "#FFFFFF",
  color: "#2563EB",
  border: "1.5px solid #2563EB",
  padding: "0.5rem 1.1rem",
  borderRadius: "8px",
  fontSize: "0.82rem",
  fontWeight: 600,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

const grayBtn = {
  display: "flex",
  alignItems: "center",
  gap: "0.3rem",
  background: "#F9FAFB",
  color: "#374151",
  border: "1px solid #E5E7EB",
  padding: "0.4rem 0.8rem",
  borderRadius: "7px",
  fontSize: "0.78rem",
  fontWeight: 600,
  cursor: "pointer",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #E5E7EB",
  borderRadius: "8px",
  padding: "0.5rem 0.7rem",
  fontSize: "0.85rem",
  color: "#111827",
  outline: "none",
};

const labelStyle = {
  display: "block",
  marginBottom: "0.25rem",
  color: "#374151",
  fontSize: "0.78rem",
  fontWeight: 600,
};

const menuItemStyle = {
  display: "block",
  width: "100%",
  textAlign: "left",
  background: "none",
  border: "none",
  padding: "0.5rem 0.9rem",
  fontSize: "0.8rem",
  color: "#374151",
  cursor: "pointer",
  fontFamily: "inherit",
};

// ---------- helpers ----------

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveText(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [meta, base64] = dataUrl.split(",");
  const mime = meta.match(/:(.*?);/)?.[1] || "application/octet-stream";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatToday() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ---------- small components ----------

function InfoRow({ icon: Icon, text }) {
  return (
    <span
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        color: text ? "#374151" : "#9CA3AF",
        fontSize: "0.82rem",
      }}
    >
      <span
        style={{
          width: "26px",
          height: "26px",
          borderRadius: "7px",
          background: "#F3F4F6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={13} color="#6B7280" />
      </span>
      {text || "Not added yet"}
    </span>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", disabled = false }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          ...inputStyle,
          background: disabled ? "#F9FAFB" : "#FFFFFF",
          color: disabled ? "#6B7280" : "#111827",
        }}
      />
    </div>
  );
}

function DocRow({
  file,
  showDefault,
  menuOpen,
  onToggleMenu,
  onPreview,
  onDownload,
  onSetDefault,
  onDelete,
}) {
  const isPdf = file.ext === "pdf";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        border: "1px solid #F3F4F6",
        borderRadius: "10px",
        padding: "0.9rem 1rem",
        flexWrap: "wrap",
        gap: "0.7rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
        <div
          style={{
            width: "38px",
            height: "38px",
            borderRadius: "8px",
            background: isPdf ? "#FEE2E2" : "#DBEAFE",
            color: isPdf ? "#B91C1C" : "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <FileText size={18} />
        </div>
        <div>
          <p style={{ margin: 0, color: "#111827", fontWeight: 600, fontSize: "0.87rem" }}>
            {file.name}
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginTop: "0.2rem" }}>
            <span style={{ color: "#9CA3AF", fontSize: "0.75rem" }}>
              Updated on {file.updated} · {file.size}
            </span>
            {file.tag && (
              <span
                style={{
                  background: file.tag === "Default" ? "#D1FAE5" : "#F3F4F6",
                  color: file.tag === "Default" ? "#047857" : "#6B7280",
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  padding: "0.1rem 0.5rem",
                  borderRadius: "9999px",
                }}
              >
                {file.tag}
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <button type="button" style={grayBtn} onClick={onPreview}>
          <Eye size={13} /> Preview
        </button>
        <button type="button" style={grayBtn} onClick={onDownload}>
          <Download size={13} /> Download
        </button>
        <div style={{ position: "relative" }}>
          <button
            type="button"
            aria-label="More actions"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMenu();
            }}
            style={{ background: "none", border: "none", padding: "0.2rem", cursor: "pointer", display: "flex" }}
          >
            <MoreVertical size={16} color="#9CA3AF" />
          </button>
          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "absolute",
                right: 0,
                top: "100%",
                background: "#FFFFFF",
                border: "1px solid #E5E7EB",
                borderRadius: "8px",
                boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
                minWidth: "150px",
                zIndex: 10,
                padding: "0.3rem 0",
              }}
            >
              {showDefault && file.tag !== "Default" && (
                <button type="button" style={menuItemStyle} onClick={onSetDefault}>
                  Set as default
                </button>
              )}
              <button type="button" style={{ ...menuItemStyle, color: "#B91C1C" }} onClick={onDelete}>
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- page ----------

export default function Profile() {
  const { user, updateUser } = useAuth();
  const name = user?.name || "Guest User";
  const roleLabel = user?.role === "employer" ? "Employer" : "Job Seeker";

  const storageId = user?.email || "guest";
  const docsKey = `jobhub_docs_${storageId}`;
  const photoKey = `jobhub_photo_${storageId}`;

  const [activeTab, setActiveTab] = useState("CV / Resume");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    education: "",
    skills: "",
  });
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [docs, setDocs] = useState(EMPTY_DOCS);
  const [photo, setPhoto] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [message, setMessage] = useState(null);

  const docInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const headerRef = useRef(null);
  const docsRef = useRef(null);

  // Load this account's saved files and photo
  useEffect(() => {
    setDocs({ ...EMPTY_DOCS, ...loadJson(docsKey, {}) });
    try {
      setPhoto(localStorage.getItem(photoKey) || "");
    } catch {
      setPhoto("");
    }
  }, [docsKey, photoKey]);

  // Hide the message banner after a few seconds
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  // Close the open "more" menu on any outside click
  useEffect(() => {
    if (openMenuId === null) return undefined;
    const close = () => setOpenMenuId(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [openMenuId]);

  const scrollToRef = (ref) => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // ----- profile editing -----

  const startEditing = () => {
    setForm({
      name: user?.name && user.name !== "Guest User" ? user.name : "",
      email: user?.email || "",
      phone: user?.phone || "",
      location: user?.location || "",
      education: user?.education || "",
      skills: (user?.skills || []).join(", "),
    });
    setSaveError("");
    setEditing(true);
    setTimeout(() => scrollToRef(headerRef), 0);
  };

  const setField = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaveError("");
    setSaving(true);
    try {
      // Save on the server so the profile is kept after logout
      const { user: saved } = await apiFetch("/api/auth/me", {
        method: "PATCH",
        body: {
          name: form.name.trim() || "Guest User",
          phone: form.phone.trim(),
          location: form.location.trim(),
          education: form.education.trim(),
          skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
        },
      });
      updateUser(saved);
      setEditing(false);
      setMessage({ type: "success", text: "Profile saved." });
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ----- documents -----

  const cfg = TAB_CONFIG[activeTab];
  const items = docs[cfg.key] || [];

  const persistDocs = (next) => {
    if (!saveText(docsKey, JSON.stringify(next))) {
      setMessage({
        type: "error",
        text: "Not enough browser storage for this file. Delete an older file or use a smaller one.",
      });
      return false;
    }
    setDocs(next);
    return true;
  };

  const handleDocChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const ext = file.name.split(".").pop().toLowerCase();
    if (!DOC_EXTENSIONS.includes(ext)) {
      setMessage({ type: "error", text: "Please choose a PDF, DOC or DOCX file." });
      return;
    }
    if (file.size > MAX_DOC_BYTES) {
      setMessage({ type: "error", text: "That file is larger than 2 MB. Please choose a smaller one." });
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const list = docs[cfg.key] || [];
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        ext,
        size: formatSize(file.size),
        updated: formatToday(),
        tag: cfg.key === "resume" ? (list.length === 0 ? "Default" : "Uploaded") : "",
        dataUrl,
      };
      if (persistDocs({ ...docs, [cfg.key]: [item, ...list] })) {
        setMessage({ type: "success", text: `${file.name} was added.` });
      }
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  const previewDoc = (file) => {
    const url = URL.createObjectURL(dataUrlToBlob(file.dataUrl));
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const downloadDoc = (file) => {
    const link = document.createElement("a");
    link.href = file.dataUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const setDefaultDoc = (id) => {
    setOpenMenuId(null);
    persistDocs({
      ...docs,
      resume: docs.resume.map((f) => ({ ...f, tag: f.id === id ? "Default" : "Uploaded" })),
    });
  };

  const deleteDoc = (id) => {
    setOpenMenuId(null);
    const remaining = (docs[cfg.key] || []).filter((f) => f.id !== id);
    if (cfg.key === "resume" && remaining.length > 0 && !remaining.some((f) => f.tag === "Default")) {
      remaining[0] = { ...remaining[0], tag: "Default" };
    }
    persistDocs({ ...docs, [cfg.key]: remaining });
  };

  // ----- profile photo -----

  const handlePhotoChosen = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ type: "error", text: "Please choose an image file." });
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setMessage({ type: "error", text: "The photo is larger than 1 MB. Please choose a smaller one." });
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (!saveText(photoKey, dataUrl)) {
        setMessage({ type: "error", text: "Not enough browser storage for this photo." });
        return;
      }
      setPhoto(dataUrl);
      setMessage({ type: "success", text: "Profile photo updated." });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  };

  // ----- quick actions -----

  const goToTab = (tab, note) => {
    setActiveTab(tab);
    if (note) setMessage({ type: "info", text: note });
    setTimeout(() => scrollToRef(docsRef), 0);
  };

  const quickActions = [
    {
      icon: FileText,
      label: "Create New Resume",
      sub: "Build a professional CV from scratch",
      onClick: () =>
        goToTab("CV / Resume", "The resume builder isn't available yet. For now, upload your CV below."),
    },
    {
      icon: UserCog,
      label: "Edit Profile",
      sub: "Update your personal and academic info",
      onClick: startEditing,
    },
    {
      icon: FolderPlus,
      label: "Manage Documents",
      sub: "Add certificates, portfolio, etc.",
      onClick: () => goToTab("Additional Documents"),
    },
  ];

  // Same five fields the Dashboard uses, so both pages show the same percentage
  const checklist = [
    { label: "Full name", done: name !== "Guest User" },
    { label: "Email address", done: Boolean(user?.email) },
    { label: "Phone number", done: Boolean(user?.phone) },
    { label: "Location", done: Boolean(user?.location) },
    { label: "Education", done: Boolean(user?.education) },
  ];

  const completedCount = checklist.filter((c) => c.done).length;
  const completionPercent = Math.round((completedCount / checklist.length) * 100);

  const bannerColors = {
    success: { background: "#D1FAE5", color: "#047857" },
    error: { background: "#FEE2E2", color: "#B91C1C" },
    info: { background: "#DBEAFE", color: "#1D4ED8" },
  };

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      {/* Hidden file pickers */}
      <input
        ref={docInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        onChange={handleDocChosen}
        style={{ display: "none" }}
      />
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoChosen}
        style={{ display: "none" }}
      />

      <h1 style={{ color: "#111827", marginBottom: "0.3rem", fontSize: "1.7rem" }}>
        Profile / Resume
      </h1>
      <p style={{ color: "#6B7280", marginBottom: "1.75rem" }}>
        Keep your profile and documents up to date so employers can find you.
      </p>

      {message && (
        <div
          role="status"
          style={{
            ...bannerColors[message.type],
            padding: "0.7rem 1rem",
            borderRadius: "10px",
            fontSize: "0.85rem",
            fontWeight: 600,
            marginBottom: "1.25rem",
          }}
        >
          {message.text}
        </div>
      )}

      <div style={{ display: "flex", gap: "1.75rem", alignItems: "flex-start", flexWrap: "wrap" }}>
        {/* Left column */}
        <div style={{ flex: 2, minWidth: "360px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Profile header card */}
          <div ref={headerRef} style={cardStyle}>
            {editing ? (
              <form onSubmit={saveProfile}>
                <h2 style={{ margin: 0, color: "#111827", fontSize: "1.15rem" }}>Edit profile</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "1rem",
                    marginTop: "1.1rem",
                  }}
                >
                  <Field label="Full name" value={form.name} onChange={setField("name")} placeholder="Jane Doe" />
                  <Field
                    label="Email address"
                    type="email"
                    value={form.email}
                    onChange={setField("email")}
                    placeholder="you@example.com"
                    disabled
                  />
                  <Field label="Phone number" value={form.phone} onChange={setField("phone")} placeholder="+880 1XXXXXXXXX" />
                  <Field label="Location" value={form.location} onChange={setField("location")} placeholder="Chattogram, Bangladesh" />
                  <Field label="Education" value={form.education} onChange={setField("education")} placeholder="B.Sc in CSE, IIUC" />
                  <Field label="Skills (separate with commas)" value={form.skills} onChange={setField("skills")} placeholder="React, Node, MongoDB" />
                </div>
                {saveError && (
                  <p style={{ color: "#DC2626", fontSize: "0.85rem", marginTop: "0.8rem" }}>{saveError}</p>
                )}
                <div style={{ display: "flex", gap: "0.7rem", marginTop: "1.25rem" }}>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{ ...primaryBtn, opacity: saving ? 0.7 : 1, cursor: saving ? "default" : "pointer" }}
                  >
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    style={{ ...grayBtn, padding: "0.55rem 1.1rem", fontSize: "0.82rem" }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "1rem",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "1.1rem" }}>
                  <div style={{ position: "relative" }}>
                    {photo ? (
                      <img
                        src={photo}
                        alt={name}
                        style={{
                          width: "72px",
                          height: "72px",
                          borderRadius: "50%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "72px",
                          height: "72px",
                          borderRadius: "50%",
                          background: "#DBEAFE",
                          color: "#2563EB",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: "1.5rem",
                        }}
                      >
                        {getInitials(name)}
                      </div>
                    )}
                    <button
                      type="button"
                      aria-label="Change profile photo"
                      onClick={() => photoInputRef.current?.click()}
                      style={{
                        position: "absolute",
                        bottom: 0,
                        right: 0,
                        background: "#2563EB",
                        borderRadius: "50%",
                        width: "26px",
                        height: "26px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        border: "2px solid #FFFFFF",
                        padding: 0,
                      }}
                    >
                      <Camera size={13} color="#FFFFFF" />
                    </button>
                  </div>
                  <div>
                    <h2 style={{ margin: 0, color: "#111827", fontSize: "1.15rem" }}>{name}</h2>
                    <p style={{ margin: "0.15rem 0 0.7rem", color: "#6B7280", fontSize: "0.85rem" }}>
                      {roleLabel}
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                      <InfoRow icon={GraduationCap} text={user?.education} />
                      <InfoRow icon={MapPin} text={user?.location} />
                      <InfoRow icon={Mail} text={user?.email} />
                      <InfoRow icon={Phone} text={user?.phone} />
                      {user?.skills?.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.2rem" }}>
                          {user.skills.map((s) => (
                            <span
                              key={s}
                              style={{
                                background: "#DBEAFE",
                                color: "#2563EB",
                                padding: "0.2rem 0.6rem",
                                borderRadius: "999px",
                                fontSize: "0.75rem",
                                fontWeight: 600,
                              }}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button type="button" onClick={startEditing} style={outlineBtn}>
                  <Edit size={14} /> Edit Profile
                </button>
              </div>
            )}
          </div>

          {/* Tabs + documents card */}
          <div ref={docsRef} style={cardStyle}>
            <div style={{ display: "flex", gap: "1.5rem", borderBottom: "1px solid #E5E7EB", marginBottom: "1.25rem", flexWrap: "wrap" }}>
              {TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setOpenMenuId(null);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    padding: "0 0 0.8rem",
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    color: activeTab === tab ? "#2563EB" : "#6B7280",
                    borderBottom: activeTab === tab ? "2px solid #2563EB" : "2px solid transparent",
                    cursor: "pointer",
                    marginBottom: "-1px",
                    fontFamily: "inherit",
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.1rem" }}>
              <h3 style={{ margin: 0, color: "#111827", fontSize: "1rem" }}>{cfg.title}</h3>
              <button type="button" style={primaryBtn} onClick={() => docInputRef.current?.click()}>
                <Upload size={14} /> {cfg.button}
              </button>
            </div>

            {items.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2.5rem 0", color: "#6B7280" }}>
                <cfg.Icon size={32} color="#D1D5DB" style={{ marginBottom: "0.8rem" }} />
                <p style={{ margin: 0, fontSize: "0.9rem" }}>{cfg.empty}</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                {items.map((file) => (
                  <DocRow
                    key={file.id}
                    file={file}
                    showDefault={cfg.key === "resume"}
                    menuOpen={openMenuId === file.id}
                    onToggleMenu={() => setOpenMenuId(openMenuId === file.id ? null : file.id)}
                    onPreview={() => previewDoc(file)}
                    onDownload={() => downloadDoc(file)}
                    onSetDefault={() => setDefaultDoc(file.id)}
                    onDelete={() => deleteDoc(file.id)}
                  />
                ))}
              </div>
            )}

            <p style={{ margin: "1.1rem 0 0", color: "#9CA3AF", fontSize: "0.74rem" }}>
              PDF, DOC or DOCX, up to 2 MB. Files are kept in this browser for now.
            </p>
          </div>
        </div>

        {/* Right column */}
        <div style={{ flex: 1, minWidth: "280px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Profile completion */}
          <div style={cardStyle}>
            <div style={{ display: "flex", alignItems: "center", gap: "1.1rem", marginBottom: "1.3rem" }}>
              <div
                style={{
                  position: "relative",
                  width: "70px",
                  height: "70px",
                  borderRadius: "50%",
                  background: `conic-gradient(#2563EB ${completionPercent * 3.6}deg, #E5E7EB 0deg)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: "54px",
                    height: "54px",
                    borderRadius: "50%",
                    background: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    color: "#111827",
                    fontSize: "0.95rem",
                  }}
                >
                  {completionPercent}%
                </div>
              </div>
              <div>
                <h3 style={{ margin: 0, color: "#111827", fontSize: "1rem" }}>Profile Completion</h3>
                <p style={{ margin: "0.2rem 0 0", color: "#6B7280", fontSize: "0.78rem" }}>
                  Complete your profile to get more job recommendations.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
              {checklist.map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    {item.done ? (
                      <CheckCircle2 size={17} color="#059669" />
                    ) : (
                      <Circle size={17} color="#D1D5DB" />
                    )}
                    <span
                      style={{
                        color: item.done ? "#374151" : "#9CA3AF",
                        fontSize: "0.85rem",
                      }}
                    >
                      {item.label}
                    </span>
                  </div>
                  {!item.done && (
                    <button
                      type="button"
                      onClick={startEditing}
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        color: "#2563EB",
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Add
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick actions */}
          <div style={cardStyle}>
            <h3 style={{ margin: "0 0 1.1rem", color: "#111827", fontSize: "1rem" }}>Quick Actions</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {quickActions.map(({ icon: Icon, label, sub, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.8rem",
                    cursor: "pointer",
                    background: "none",
                    border: "none",
                    padding: 0,
                    textAlign: "left",
                    width: "100%",
                    fontFamily: "inherit",
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "9px",
                      background: "#DBEAFE",
                      color: "#2563EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <div>
                    <p style={{ margin: 0, color: "#111827", fontSize: "0.85rem", fontWeight: 600 }}>
                      {label}
                    </p>
                    <p style={{ margin: "0.1rem 0 0", color: "#9CA3AF", fontSize: "0.75rem" }}>{sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Stand out card */}
          <div style={{ ...cardStyle, background: "#111827", border: "none" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: "rgba(37, 99, 235, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "0.9rem",
              }}
            >
              <Sparkles size={20} color="#60A5FA" />
            </div>
            <h3 style={{ margin: "0 0 0.4rem", color: "#FFFFFF", fontSize: "0.95rem" }}>
              Stand out from the crowd!
            </h3>
            <p style={{ margin: "0 0 1.1rem", color: "#9CA3AF", fontSize: "0.8rem", lineHeight: 1.5 }}>
              A complete profile and updated CV can help you get noticed by employers.
            </p>
            <button
              type="button"
              onClick={startEditing}
              style={{
                background: "#2563EB",
                color: "#FFFFFF",
                border: "none",
                padding: "0.6rem 1.1rem",
                borderRadius: "8px",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Update Now →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}