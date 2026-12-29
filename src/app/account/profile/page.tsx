"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AvatarCropModal } from "@/components/AvatarCropModal";
import {
  User,
  CheckCircle2,
  ShieldCheck,
  Upload,
  Clock,
  AlertTriangle,
  GraduationCap,
  Phone,
  BookOpen,
} from "lucide-react";

interface KycRecord {
  id: string;
  document_type: string;
  document_number: string;
  institution_name: string | null;
  requested_loan_days: number;
  status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  submitted_at: string;
}

export default function AccountProfilePage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [hasAvatar, setHasAvatar] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [profile, setProfile] = useState({
    full_name: "",
    father_name: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    national_id_number: "",
    occupation: "student",
    institution_name: "",
    student_id_number: "",
    city: "",
    address_line: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    preferred_loan_days: 14,
    preferred_language: "en",
    bio: "",
  });
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // KYC state
  const [kyc, setKyc] = useState<KycRecord | null>(null);
  const [docType, setDocType] = useState<"student_card" | "national_id" | "passport" | "university_letter">("student_card");
  const [docNumber, setDocNumber] = useState("");
  const [kycInstitution, setKycInstitution] = useState("");
  const [loanDays, setLoanDays] = useState<7 | 14>(14);
  const [frontAssetId, setFrontAssetId] = useState<string | null>(null);
  const [selfieAssetId, setSelfieAssetId] = useState<string | null>(null);
  const [frontName, setFrontName] = useState<string | null>(null);
  const [selfieName, setSelfieName] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [kycMsg, setKycMsg] = useState<string | null>(null);
  const [kycErr, setKycErr] = useState<string | null>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);

  async function loadAll() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setEmail(user.email ?? "");

    const [{ data: p }, kycRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      fetch("/api/account/kyc"),
    ]);

    if (p) {
      setIsVerified(Boolean(p.is_verified));
      setHasAvatar(Boolean(p.avatar_asset_id));
      setProfile({
        full_name: p.full_name ?? "",
        father_name: p.father_name ?? "",
        phone: p.phone ?? "",
        date_of_birth: p.date_of_birth ?? "",
        gender: p.gender ?? "",
        national_id_number: p.national_id_number ?? "",
        occupation: p.occupation ?? "student",
        institution_name: p.institution_name ?? "",
        student_id_number: p.student_id_number ?? "",
        city: p.city ?? "",
        address_line: p.address_line ?? "",
        emergency_contact_name: p.emergency_contact_name ?? "",
        emergency_contact_phone: p.emergency_contact_phone ?? "",
        preferred_loan_days: p.preferred_loan_days === 7 ? 7 : 14,
        preferred_language: p.preferred_language ?? "en",
        bio: p.bio ?? "",
      });
    }

    if (kycRes.ok) {
      const json = await kycRes.json();
      if (json.kyc) {
        setKyc(json.kyc);
        setDocType(json.kyc.document_type);
        setDocNumber(json.kyc.document_number);
        setKycInstitution(json.kyc.institution_name ?? "");
        setLoanDays(json.kyc.requested_loan_days === 7 ? 7 : 14);
      }
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function uploadProfileAvatar(file: File) {
    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/account/avatar", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Avatar upload failed");

      setHasAvatar(true);
      setAvatarVersion((v) => v + 1);
      setProfileMsg("Profile photo updated!");
      router.refresh();
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Avatar upload failed");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setSavingProfile(false);
    setProfileMsg(res.ok ? "Reader profile saved successfully." : "Could not update profile.");
  }

  async function uploadPrivateKycFile(file: File, which: "front" | "selfie") {
    setKycErr(null);
    setUploadStatus(`Uploading ${file.name} to private R2...`);
    try {
      const initRes = await fetch("/api/uploads/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose: "kyc_document",
          mimeType: file.type,
          sizeBytes: file.size,
          filename: file.name,
        }),
      });
      const initJson = await initRes.json();
      if (!initRes.ok) throw new Error(initJson.error || "Upload init failed");

      const putRes = await fetch(initJson.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!putRes.ok) throw new Error("Upload to R2 failed");

      const compRes = await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: initJson.sessionId, filename: file.name }),
      });
      const compJson = await compRes.json();
      if (!compRes.ok) throw new Error(compJson.error || "Verification failed");

      if (which === "front") {
        setFrontAssetId(compJson.asset.id);
        setFrontName(file.name);
      } else {
        setSelfieAssetId(compJson.asset.id);
        setSelfieName(file.name);
      }
      setUploadStatus(null);
    } catch (err) {
      setUploadStatus(null);
      setKycErr(err instanceof Error ? err.message : "Upload failed");
    }
  }

  async function submitKyc(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) {
      setKycErr("Please accept the home borrowing terms.");
      return;
    }
    setSubmittingKyc(true);
    setKycErr(null);
    setKycMsg(null);
    const res = await fetch("/api/account/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        documentType: docType,
        documentNumber: docNumber,
        institutionName: kycInstitution || profile.institution_name,
        requestedLoanDays: loanDays,
        frontAssetId,
        selfieAssetId,
      }),
    });
    const json = await res.json();
    setSubmittingKyc(false);
    if (!res.ok) {
      setKycErr(json.error || "KYC submission failed");
      return;
    }
    setKyc(json.kyc);
    setKycMsg("KYC submitted! Our library team will review and activate your borrowing access.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414]">
            Reader Profile &amp; Lending KYC
          </h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Complete your personal profile and verify your student/reader identity to borrow physical books for 1 or 2 weeks.
          </p>
        </div>
        {kyc?.status === "approved" ? (
          <span className="clay-pill px-4 py-2 text-xs font-semibold text-[#4D7C0F] bg-lime-50 border-lime-200 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Home Borrowing Active ({kyc.requested_loan_days} Days)
          </span>
        ) : kyc?.status === "pending" ? (
          <span className="clay-pill px-4 py-2 text-xs font-semibold text-[#0A66A6] bg-sky-50 border-sky-200 inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> KYC Under Review
          </span>
        ) : (
          <span className="clay-pill px-4 py-2 text-xs font-semibold text-[#F15A24] bg-orange-50 border-orange-200 inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" /> KYC Required for Home Loans
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Comprehensive Reader Profile */}
        <form onSubmit={saveProfile} className="xl:col-span-7 rounded-3xl bg-white p-4 sm:p-7 shadow-[0_8px_24px_rgba(15,23,42,0.05)] border border-slate-100 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
            <div className="flex items-center gap-2 font-serif text-lg sm:text-xl font-bold text-[#141414]">
              <User className="w-5 h-5 text-[#0095D9] shrink-0" />
              <span>Personal &amp; Academic Info</span>
            </div>
            {isVerified && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-lime-50 text-[#4D7C0F] text-[11px] font-bold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            )}
          </div>

          {/* Profile Avatar Upload (gulzar-avatars R2 bucket) */}
          <div className="clay-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {hasAvatar ? (
                <img
                  src={`/api/account/avatar?v=${avatarVersion}`}
                  alt="Profile photo"
                  className="w-16 h-16 rounded-2xl object-cover border border-white shadow-sm shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0095D9] via-[#0A66A6] to-[#D91B5C] text-white font-bold text-xl flex items-center justify-center shrink-0">
                  {(profile.full_name || "R").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <div className="text-sm font-semibold text-[#141414]">Profile Photo</div>
                <div className="text-xs text-zinc-500">Stored securely in Cloudflare R2 (`gulzar-avatars`).</div>
              </div>
            </div>
            <label className="clay-pill px-4 py-2 text-xs font-semibold text-[#0A66A6] cursor-pointer hover:bg-sky-50 shrink-0 text-center">
              {uploadingAvatar ? "Uploading..." : hasAvatar ? "Change Photo" : "Upload Photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setCropFile(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {cropFile && (
            <AvatarCropModal
              file={cropFile}
              onCancel={() => setCropFile(null)}
              onConfirm={(cropped) => {
                setCropFile(null);
                uploadProfileAvatar(cropped);
              }}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Full Name *</label>
              <input
                type="text"
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                required
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Father&apos;s Name</label>
              <input
                type="text"
                value={profile.father_name}
                onChange={(e) => setProfile({ ...profile, father_name: e.target.value })}
                placeholder="Optional"
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Email</label>
              <input
                type="email"
                value={email}
                disabled
                className="clay-input w-full px-3.5 py-2.5 text-sm text-zinc-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Phone Number</label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                placeholder="+93 ..."
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Date of Birth</label>
              <input
                type="date"
                value={profile.date_of_birth}
                onChange={(e) => setProfile({ ...profile, date_of_birth: e.target.value })}
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Gender</label>
              <select
                value={profile.gender}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0A66A6] mb-3">
              <GraduationCap className="w-4 h-4" /> Academic / Reader Status
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Occupation / Role</label>
                <select
                  value={profile.occupation}
                  onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher / Professor</option>
                  <option value="researcher">Researcher</option>
                  <option value="general_reader">General Reader</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">School / University</label>
                <input
                  type="text"
                  value={profile.institution_name}
                  onChange={(e) => setProfile({ ...profile, institution_name: e.target.value })}
                  placeholder="University or School name"
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Student ID Number</label>
                <input
                  type="text"
                  value={profile.student_id_number}
                  onChange={(e) => setProfile({ ...profile, student_id_number: e.target.value })}
                  placeholder="STU-..."
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">National ID / Tazkira</label>
                <input
                  type="text"
                  value={profile.national_id_number}
                  onChange={(e) => setProfile({ ...profile, national_id_number: e.target.value })}
                  placeholder="ID number"
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F15A24] mb-3">
              <Phone className="w-4 h-4" /> Residence &amp; Emergency Contact
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">City</label>
                <input
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  placeholder="City"
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Home Address</label>
                <input
                  type="text"
                  value={profile.address_line}
                  onChange={(e) => setProfile({ ...profile, address_line: e.target.value })}
                  placeholder="Street / District"
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Emergency Contact Name</label>
                <input
                  type="text"
                  value={profile.emergency_contact_name}
                  onChange={(e) => setProfile({ ...profile, emergency_contact_name: e.target.value })}
                  placeholder="Parent / Guardian / Relative"
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Emergency Contact Phone</label>
                <input
                  type="text"
                  value={profile.emergency_contact_phone}
                  onChange={(e) => setProfile({ ...profile, emergency_contact_phone: e.target.value })}
                  placeholder="+93 ..."
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-100">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Preferred Language</label>
              <select
                value={profile.preferred_language}
                onChange={(e) => setProfile({ ...profile, preferred_language: e.target.value })}
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value="en">English</option>
                <option value="fa">Persian / Dari</option>
                <option value="ar">Arabic</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">Default Home Loan Term</label>
              <select
                value={profile.preferred_loan_days}
                onChange={(e) => setProfile({ ...profile, preferred_loan_days: Number(e.target.value) })}
                className="clay-input w-full px-3.5 py-2.5 text-sm"
              >
                <option value={7}>7 Days (1 Week)</option>
                <option value={14}>14 Days (2 Weeks)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1">Reading Interests / Bio</label>
            <textarea
              rows={2}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              placeholder="Tell us about the subjects you love reading..."
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-[#65A30D]">{profileMsg}</span>
            <button type="submit" disabled={savingProfile} className="clay-btn-primary px-6 py-2.5 text-xs font-semibold">
              {savingProfile ? "Saving..." : "Save Full Profile"}
            </button>
          </div>
        </form>

        {/* Right: Student & Reader KYC Verification for Home Book Borrowing */}
        <div className="xl:col-span-5 clay-surface p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#D91B5C] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#141414]">
                Student &amp; Home Borrowing KYC
              </h2>
              <p className="text-xs text-zinc-500">
                Required to borrow physical books home for 1–2 weeks.
              </p>
            </div>
          </div>

          {kyc?.status === "approved" ? (
            <div className="clay-card p-5 bg-lime-50/50 border-lime-200 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#4D7C0F] text-sm">
                <CheckCircle2 className="w-5 h-5" />
                KYC Approved — Borrowing Activated!
              </div>
              <p className="text-xs text-zinc-700 leading-relaxed">
                You are verified to reserve and borrow library copies for{" "}
                <strong>{kyc.requested_loan_days} days</strong> ({kyc.requested_loan_days === 7 ? "1 week" : "2 weeks"}) at a time.
              </p>
              <div className="text-xs text-zinc-500 pt-1">
                Document: <span className="uppercase font-medium">{kyc.document_type.replace("_", " ")}</span> ·{" "}
                <span className="font-mono">{kyc.document_number}</span>
              </div>
            </div>
          ) : (
            <form onSubmit={submitKyc} className="space-y-4">
              {kyc?.status === "rejected" && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-[#D91B5C]">
                  <strong>KYC Rejected:</strong> {kyc.rejection_reason || "Please upload clearer documents and resubmit."}
                </div>
              )}
              {kyc?.status === "pending" && (
                <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-[#0A66A6]">
                  Your KYC is currently <strong>pending review</strong> by our librarian. You can update your documents below if needed.
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">Home Borrowing Duration *</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { days: 7 as const, label: "1 Week (7 Days)" },
                    { days: 14 as const, label: "2 Weeks (14 Days)" },
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setLoanDays(opt.days)}
                      className={`clay-card p-3 text-xs font-semibold flex items-center justify-center gap-1.5 ${
                        loanDays === opt.days
                          ? "border-[#0095D9] bg-sky-50/60 text-[#0A66A6]"
                          : "text-zinc-600"
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">ID Document Type *</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as typeof docType)}
                    className="clay-input w-full px-3 py-2.5 text-sm"
                  >
                    <option value="student_card">Student ID Card</option>
                    <option value="national_id">National ID / Tazkira</option>
                    <option value="passport">Passport</option>
                    <option value="university_letter">University Letter</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 mb-1">Document Number *</label>
                  <input
                    type="text"
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    placeholder="Card / ID #"
                    required
                    className="clay-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">School / University Name</label>
                <input
                  type="text"
                  value={kycInstitution}
                  onChange={(e) => setKycInstitution(e.target.value)}
                  placeholder={profile.institution_name || "e.g. Kabul University"}
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Private R2 Uploads */}
              <div className="space-y-3">
                <div className="clay-card p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#141414]">
                    <span className="inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#0095D9]" /> ID / Student Card Front *
                    </span>
                    {frontName && <span className="text-[#65A30D]">{frontName}</span>}
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPrivateKycFile(f, "front");
                    }}
                    className="block w-full text-xs text-zinc-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-sky-50 file:text-[#0A66A6] file:font-semibold"
                  />
                </div>

                <div className="clay-card p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#141414]">
                    <span className="inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#D91B5C]" /> Selfie / Reader Photo (Optional)
                    </span>
                    {selfieName && <span className="text-[#65A30D]">{selfieName}</span>}
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPrivateKycFile(f, "selfie");
                    }}
                    className="block w-full text-xs text-zinc-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-rose-50 file:text-[#D91B5C] file:font-semibold"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-zinc-600">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I confirm these details are accurate and agree to return borrowed Gulzar Books copies within {loanDays} days in good condition.
                </span>
              </label>

              {uploadStatus && <p className="text-xs text-[#0A66A6]">{uploadStatus}</p>}
              {kycErr && <p className="text-xs text-[#D91B5C] font-semibold">{kycErr}</p>}
              {kycMsg && <p className="text-xs text-[#65A30D] font-semibold">{kycMsg}</p>}

              <button
                type="submit"
                disabled={submittingKyc}
                className="clay-btn-primary w-full py-3 px-5 text-xs font-semibold disabled:opacity-50"
              >
                {submittingKyc ? "Submitting KYC..." : "Submit KYC & Request Borrowing Access"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
