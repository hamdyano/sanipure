import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import RevealSection from "../components/shared/RevealSection";
import WishlistSection, { GreenArrow } from "../components/profile/WishlistSection";
import {
  getProfile,
  isAuthenticated,
  isValidPhone,
  signOut,
  updateProfile,
  uploadProfileImage,
  type Profile,
  type ProfileInput,
  type UserRole,
} from "../api/clientApi";
import { useWishlist } from "../lib/wishlist";
import {
  showErrorToast,
  showSuccessToast,
  showUnexpectedErrorToast,
} from "../lib/toast";

// Dark page with a faint grid, an orange glow behind the photo, thin orange lines
// over each section's title, and orange circle accents on buttons and cards.

const inputClasses =
  "w-full rounded-lg border border-white/15 bg-[#0d0c0b] px-4 py-3 text-sm text-white placeholder-white/35 outline-none transition-colors focus:border-sani-500";

const primaryButton =
  "rounded-full bg-sani-500 px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-sani-400 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButton =
  "rounded-full border border-sani-500/30 bg-[#17120c] px-6 py-3 text-sm font-medium text-white transition-colors hover:border-sani-500/70 disabled:cursor-not-allowed disabled:opacity-60";

const BIO_MAX = 500;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

const ROLE_LABELS: Record<UserRole, string> = {
  visitor: "Member",
  data_entry: "Data Entry",
  admin: "Admin",
};

// The optional details that count towards "profile complete".
const COMPLETION_FIELDS: { key: keyof Profile; label: string }[] = [
  { key: "avatarUrl", label: "photo" },
  { key: "fullName", label: "full name" },
  { key: "phone", label: "phone" },
  { key: "jobTitle", label: "job title" },
  { key: "location", label: "location" },
  { key: "bio", label: "bio" },
];

const toFormValues = (profile: Profile): ProfileInput => ({
  username: profile.username,
  fullName: profile.fullName ?? "",
  phone: profile.phone ?? "",
  jobTitle: profile.jobTitle ?? "",
  location: profile.location ?? "",
  bio: profile.bio ?? "",
  avatarUrl: profile.avatarUrl ?? "",
});

const getServerErrorMessage = (err: unknown): string | null =>
  axios.isAxiosError(err) && typeof err.response?.data?.message === "string"
    ? err.response.data.message
    : null;

const reportError = (err: unknown) => {
  const message = getServerErrorMessage(err);
  if (message) showErrorToast(message);
  else showUnexpectedErrorToast();
};

// The session is no longer valid (token expired, or the account is gone).
const isSessionError = (err: unknown) =>
  axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 404);

const initialsOf = (profile: Pick<Profile, "fullName" | "username">) =>
  (profile.fullName || profile.username)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

// ---------------------------------------------------------------------------
// Small pieces of the design
// ---------------------------------------------------------------------------

const AccentLine = ({ className = "" }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={`block h-px w-36 bg-gradient-to-r from-sani-500/80 to-transparent ${className}`}
  />
);

const iconPaths = {
  heart:
    "M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z",
  basket: "M5 10h14l-1.4 9H6.4L5 10Zm3 0 4-6 4 6M9.5 14v2m5-2v2",
  check: "m7 12.5 3.2 3L17 9",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  calendar: "M5 6h14v14H5V6Zm0 4h14M9 4v4m6-4v4",
  pin: "M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  gauge: "M4 16a8 8 0 1 1 16 0M12 16l4-5",
  mail: "M4 6h16v12H4V6Zm0 0 8 7 8-7",
  phone:
    "M6.6 3.5h3l1.5 4.2-2 1.3a11 11 0 0 0 5.9 5.9l1.3-2 4.2 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z",
  chat: "M4.5 19.5 6 15.6A7.5 7.5 0 1 1 8.6 18l-4.1 1.5Z",
};

const Icon = ({ name, className = "h-4 w-4" }: { name: keyof typeof iconPaths; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={iconPaths[name]} />
  </svg>
);

// A pill like "See my work": orange circle with an icon, then the label.
const pillClasses =
  "flex items-center gap-2.5 rounded-full border border-sani-500/30 bg-[#17120c]/80 py-1.5 pl-1.5 pr-5 text-sm text-white backdrop-blur transition-colors hover:border-sani-500/70 md:text-base";

const PillIcon = ({ name }: { name: keyof typeof iconPaths }) => (
  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-sani-500 text-black">
    <Icon name={name} />
  </span>
);

const Avatar = ({ url, initials, size }: { url: string | null; initials: string; size: "md" | "hero" }) => {
  if (size === "hero") {
    return url ? (
      <img
        src={url}
        alt=""
        className="h-64 w-64 rounded-full object-cover [mask-image:linear-gradient(to_bottom,black_60%,transparent_98%)] md:h-80 md:w-80"
      />
    ) : (
      <div
        aria-hidden="true"
        className="flex h-64 w-64 items-center justify-center rounded-full bg-gradient-to-b from-sani-900/60 to-transparent pb-16 text-7xl font-light text-white/80 md:h-80 md:w-80"
      >
        {initials}
      </div>
    );
  }
  return url ? (
    <img src={url} alt="" className="h-20 w-20 shrink-0 rounded-full border border-sani-500/30 object-cover" />
  ) : (
    <div
      aria-hidden="true"
      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-sani-500/30 bg-sani-900/30 text-xl font-semibold text-white"
    >
      {initials}
    </div>
  );
};

const Field = ({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 flex items-baseline justify-between gap-4 text-sm text-white/70">
      {label}
      {hint && <span className="text-xs text-white/40">{hint}</span>}
    </span>
    {children}
  </label>
);

// One detail in the account grid: tiny label, value, or "Not added yet".
const DetailCard = ({ label, value }: { label: string; value: string | null }) => (
  <div className="rounded-lg border border-white/10 bg-[#13110f]/80 px-5 py-4">
    <p className="text-[0.6875rem] uppercase tracking-[0.15em] text-white/40">{label}</p>
    <p className={`mt-1.5 break-words text-sm ${value ? "text-white" : "text-white/30"}`}>
      {value || "Not added yet"}
    </p>
  </div>
);

// One icon in the "Contact details" bar, linked when it can be.
const ContactItem = ({
  icon,
  label,
  value,
  href,
  color,
}: {
  icon: keyof typeof iconPaths;
  label: string;
  value: string | null;
  href?: string;
  color: string;
}) => {
  const content = (
    <>
      <span className={value ? color : "text-white/25"}>
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <span className="max-w-[11rem] truncate text-xs text-white/80" title={value ?? undefined}>
        {value || "Not added"}
      </span>
      <span className="text-[0.625rem] text-white/40">{label}</span>
    </>
  );
  const classes = "flex min-w-[5.5rem] flex-col items-center gap-1 px-2 py-1";
  return value && href ? (
    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={`${classes} rounded-lg transition-colors hover:bg-white/5`}>
      {content}
    </a>
  ) : (
    <div className={classes}>{content}</div>
  );
};

// ---------------------------------------------------------------------------

const ProfilePage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const wishlist = useWishlist();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileInput | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const endSession = useCallback(
    (err: unknown) => {
      signOut();
      showErrorToast(getServerErrorMessage(err) ?? "Please sign in again.");
      navigate("/admin", { replace: true });
    },
    [navigate],
  );

  const fetchProfile = useCallback(
    () =>
      getProfile().then(setProfile, (err: unknown) => {
        if (isSessionError(err)) endSession(err);
        else setLoadFailed(true);
      }),
    [endSession],
  );

  const load = () => {
    setLoadFailed(false);
    fetchProfile();
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/admin", { replace: true });
      return;
    }
    fetchProfile();
  }, [navigate, fetchProfile]);

  const startEditing = () => {
    if (!profile) return;
    setForm(toFormValues(profile));
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEditing = () => {
    setEditing(false);
    setForm(null);
  };

  const setField = (key: keyof ProfileInput, value: string) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so picking the same file again still fires
    if (!file) return;

    if (!AVATAR_TYPES.includes(file.type)) {
      showErrorToast("Please choose a JPG, PNG, WEBP, GIF or AVIF image.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      showErrorToast("That photo is too large. Please choose one under 5 MB.");
      return;
    }

    setUploading(true);
    try {
      setField("avatarUrl", await uploadProfileImage(file));
    } catch (err) {
      reportError(err);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;

    if (!form.username.trim()) {
      showErrorToast("Username is required.");
      return;
    }
    if (!form.phone.trim()) {
      showErrorToast("Phone number is required.");
      return;
    }
    if (!isValidPhone(form.phone)) {
      showErrorToast("Enter a valid phone number.");
      return;
    }

    setSaving(true);
    try {
      setProfile(await updateProfile(form));
      setEditing(false);
      setForm(null);
      showSuccessToast("Profile saved");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) endSession(err);
      else reportError(err);
    } finally {
      setSaving(false);
    }
  };

  const scrollToWishlist = () =>
    document.getElementById("wishlist")?.scrollIntoView({ behavior: "smooth", block: "start" });

  const missing = profile ? COMPLETION_FIELDS.filter(({ key }) => !profile[key]) : [];
  const completion = Math.round(
    ((COMPLETION_FIELDS.length - missing.length) / COMPLETION_FIELDS.length) * 100,
  );

  // "Ahmed Hassan" -> big "Ahmed" with "HASSAN" spaced out above it; a
  // single name shows the username there instead.
  const displayName = profile ? profile.fullName || profile.username : "";
  const [firstName = "", ...otherNames] = displayName.split(/\s+/).filter(Boolean);
  const overline = otherNames.length ? otherNames.join(" ") : profile ? `@${profile.username}` : "";
  const whatsappNumber = profile?.phone?.replace(/[^\d]/g, "");

  return (
    <div className="relative isolate overflow-hidden bg-[#0d0c0b] text-white">
      {/* Faint grid and the orange glow behind the photo. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "3.5rem 3.5rem",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[46rem] w-[60rem] -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at center 40%, rgba(247,148,29,0.20), rgba(247,148,29,0.05) 45%, transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-24 md:pt-28">
        {!profile ? (
          <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#13110f]/80 p-8 text-center">
            {loadFailed ? (
              <>
                <p className="text-white/70">We couldn't load your profile.</p>
                <button type="button" onClick={load} className={`${primaryButton} mt-6`}>
                  Try Again
                </button>
              </>
            ) : (
              <p className="text-white/50">Loading your profile…</p>
            )}
          </div>
        ) : editing && form ? (
          <RevealSection>
            <AccentLine />
            <h1 className="mt-5 text-3xl font-light md:text-4xl">edit profile</h1>
            <form
              onSubmit={handleSave}
              className="mt-8 flex flex-col gap-5 rounded-2xl border border-white/10 bg-[#13110f]/80 p-6 backdrop-blur sm:p-8"
            >
              <div className="flex flex-wrap items-center gap-5">
                <Avatar
                  url={form.avatarUrl || null}
                  initials={initialsOf({ fullName: form.fullName, username: form.username || "?" })}
                  size="md"
                />
                <div className="flex flex-wrap gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={AVATAR_TYPES.join(",")}
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading || saving}
                    className={secondaryButton}
                  >
                    {uploading ? "Uploading…" : form.avatarUrl ? "Change Photo" : "Add Photo"}
                  </button>
                  {form.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setField("avatarUrl", "")}
                      disabled={uploading || saving}
                      className="px-2 text-sm text-white/60 transition-colors hover:text-white"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Username" hint="Required">
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setField("username", e.target.value)}
                    maxLength={50}
                    className={inputClasses}
                  />
                </Field>
                <Field label="Full Name">
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setField("fullName", e.target.value)}
                    maxLength={100}
                    autoComplete="name"
                    className={inputClasses}
                    placeholder="e.g. Ahmed Hassan"
                  />
                </Field>
                <Field label="Phone" hint="Required">
                  <input
                    type="tel"
                    aria-required="true"
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    maxLength={30}
                    autoComplete="tel"
                    className={inputClasses}
                    placeholder="+20 100 000 0000"
                  />
                </Field>
                <Field label="Job Title">
                  <input
                    type="text"
                    value={form.jobTitle}
                    onChange={(e) => setField("jobTitle", e.target.value)}
                    maxLength={100}
                    autoComplete="organization-title"
                    className={inputClasses}
                    placeholder="e.g. Sales Manager"
                  />
                </Field>
                <Field label="Location">
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setField("location", e.target.value)}
                    maxLength={100}
                    className={inputClasses}
                    placeholder="e.g. Cairo, Egypt"
                  />
                </Field>
                <Field label="Email" hint="Used to sign in">
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className={`${inputClasses} cursor-not-allowed text-white/50`}
                  />
                </Field>
              </div>

              <Field label="Bio" hint={`${form.bio.length}/${BIO_MAX}`}>
                <textarea
                  value={form.bio}
                  onChange={(e) => setField("bio", e.target.value)}
                  maxLength={BIO_MAX}
                  rows={4}
                  className={`${inputClasses} resize-y`}
                  placeholder="A few words about you and your role at Sanipure"
                />
              </Field>

              <div className="mt-2 flex flex-wrap gap-3">
                <button type="submit" disabled={saving || uploading} className={primaryButton}>
                  {saving ? "Saving…" : "Save Changes"}
                </button>
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className={secondaryButton}
                >
                  Cancel
                </button>
              </div>
            </form>
          </RevealSection>
        ) : (
          <>
            {/* Top pills */}
            <nav aria-label="Profile" className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={scrollToWishlist} className={pillClasses}>
                <PillIcon name="heart" />
                My wishlist
              </button>
              <Link to="/products" className={pillClasses}>
                <PillIcon name="basket" />
                Browse products
              </Link>
              <button type="button" onClick={startEditing} className={pillClasses}>
                <PillIcon name="check" />
                Edit profile
              </button>
            </nav>

            {/* Hero: title on the left, photo and big name in the middle, bio on the right. */}
            <section className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
              <div className="order-2 text-center lg:order-1 lg:text-left">
                <AccentLine className="mx-auto lg:mx-0" />
                <p className="mt-4 text-2xl font-light leading-snug md:text-[1.7rem]">
                  {profile.jobTitle || <span className="text-white/35">Add your job title</span>}
                </p>
                {profile.location && (
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-white/50 lg:justify-start">
                    <Icon name="pin" className="h-3.5 w-3.5 text-sani-500" />
                    {profile.location}
                  </p>
                )}
              </div>

              <div className="order-1 flex flex-col items-center lg:order-2">
                <Avatar url={profile.avatarUrl} initials={initialsOf(profile)} size="hero" />
                <div className="relative z-10 -mt-20 text-center md:-mt-24">
                  <p className="text-xs uppercase tracking-[0.6em] text-sani-500 md:text-sm">
                    {overline}
                  </p>
                  <h1 className="mt-1 break-words bg-gradient-to-b from-white via-white/90 to-white/40 bg-clip-text font-sans text-7xl font-semibold leading-none tracking-tight text-transparent md:text-[8.5rem]">
                    {firstName}
                  </h1>
                </div>
              </div>

              <div className="order-3 text-center text-sm leading-relaxed text-white/85 lg:text-justify">
                {profile.bio ? (
                  <p className="whitespace-pre-line">{profile.bio}</p>
                ) : (
                  <button
                    type="button"
                    onClick={startEditing}
                    className="text-white/40 underline underline-offset-4 hover:text-white/70"
                  >
                    Add a few words about yourself
                  </button>
                )}
              </div>
            </section>

            {/* Faded facts row, like the tool logos under the name. */}
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-white/35">
              {[
                { icon: "user" as const, text: ROLE_LABELS[profile.role] },
                { icon: "calendar" as const, text: `Since ${formatDate(profile.createdAt)}` },
                {
                  icon: "heart" as const,
                  text:
                    wishlist.status === "ready"
                      ? `${wishlist.items.length} saved`
                      : "Wishlist",
                },
                { icon: "gauge" as const, text: `${completion}% complete` },
              ].map(({ icon, text }) => (
                <span key={icon} className="flex items-center gap-2 text-base font-medium md:text-lg">
                  <Icon name={icon} className="h-5 w-5" />
                  {text}
                </span>
              ))}
            </div>

            {/* Account details */}
            <RevealSection className="mt-20">
              <AccentLine />
              <h2 className="mt-5 max-w-3xl text-3xl font-light leading-tight md:text-4xl">
                {missing.length > 0
                  ? "Complete your profile, so our team knows who to reach…"
                  : `Welcome back, ${firstName}. Your profile is complete.`}
              </h2>
              <p className="mt-3 max-w-3xl text-xs leading-relaxed text-white/45">
                {missing.length > 0
                  ? `Still missing: ${missing.map((f) => f.label).join(", ")}.`
                  : "Keep your details up to date so we can get in touch about the products you save."}{" "}
                Member since {formatDate(profile.createdAt)}.
              </p>

              {missing.length > 0 && (
                <div className="mt-6 flex max-w-3xl flex-wrap items-center gap-4">
                  <div
                    className="h-1.5 min-w-[12rem] flex-1 overflow-hidden rounded-full bg-white/10"
                    role="progressbar"
                    aria-valuenow={completion}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Profile completion"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sani-700 to-sani-400"
                      style={{ width: `${completion}%` }}
                    />
                  </div>
                  <span className="text-sm text-white/60">{completion}%</span>
                  <button
                    type="button"
                    onClick={startEditing}
                    className="group flex items-center gap-3 rounded-full border border-sani-500/30 bg-[#17120c] py-1.5 pl-5 pr-1.5 text-sm transition-colors hover:border-sani-500/70"
                  >
                    Complete Profile
                    <GreenArrow />
                  </button>
                </div>
              )}

              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <DetailCard label="Full Name" value={profile.fullName} />
                <DetailCard label="Username" value={profile.username} />
                <DetailCard label="Email" value={profile.email} />
                <DetailCard label="Phone" value={profile.phone} />
                <DetailCard label="Job Title" value={profile.jobTitle} />
                <DetailCard label="Location" value={profile.location} />
              </div>
            </RevealSection>

            {/* Wishlist */}
            <RevealSection className="mt-20 scroll-mt-28">
              <div id="wishlist" className="scroll-mt-28">
                <WishlistSection />
              </div>
            </RevealSection>

            {/* Contact details */}
            <RevealSection className="mt-20 flex flex-col items-center">
              <h2 className="text-2xl font-light">Contact details</h2>
              <div className="mt-4 flex flex-wrap justify-center gap-1 rounded-2xl border border-sani-500/30 bg-[#16110b]/80 px-3 py-2">
                <ContactItem
                  icon="mail"
                  label="Email"
                  value={profile.email}
                  href={`mailto:${profile.email}`}
                  color="text-red-400"
                />
                <ContactItem
                  icon="phone"
                  label="Phone"
                  value={profile.phone}
                  href={profile.phone ? `tel:${profile.phone.replace(/\s+/g, "")}` : undefined}
                  color="text-sky-400"
                />
                <ContactItem
                  icon="chat"
                  label="WhatsApp"
                  value={profile.phone}
                  href={whatsappNumber ? `https://wa.me/${whatsappNumber}` : undefined}
                  color="text-green-500"
                />
                <ContactItem
                  icon="pin"
                  label="Location"
                  value={profile.location}
                  color="text-pink-500"
                />
              </div>
            </RevealSection>
          </>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
