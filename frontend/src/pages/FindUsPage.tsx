import { useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import RevealSection from "../components/shared/RevealSection";
import WorkTogetherTitle from "../components/WorkTogetherTitle";
import { showErrorToast, showSuccessToast } from "../lib/toast";
import { HERO_FADE_LAYER_RAISED, HERO_FADE_PAGE } from "../lib/heroFade";
import heroImage from "../assets/who we are photos/Factory 1.png";

const CONTACT_EMAIL = "info@sanipure-eg.com";

// Same places as the footer's location links.
const locations = {
  hq: {
    label: "Head Quarters",
    mapsUrl: "https://maps.app.goo.gl/SH1X8QyuMLeNyZ3J9",
  },
  factory: {
    label: "Factory",
    mapsUrl: "https://maps.app.goo.gl/YC6qkUwULUoKTP359",
  },
} as const;

// The grey cards beside the form: an icon, a heading, then one or more links.
const contactInfo: {
  title: string;
  icon: ReactNode;
  links: { text: string; href: string; external?: boolean }[];
  small?: boolean;
}[] = [
  {
    title: "Email",
    icon: (
      <svg viewBox="0 0 44 34" aria-hidden="true" className="h-[2.125rem] w-11">
        <rect width="44" height="34" rx="5" fill="currentColor" />
        <path
          d="M1.5 2.5 22 19 42.5 2.5M1.5 31.5 16.5 14.6M42.5 31.5 27.5 14.6"
          fill="none"
          stroke="#797a7c"
          strokeWidth="1.2"
        />
      </svg>
    ),
    links: [{ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }],
  },
  {
    title: "Phone",
    icon: (
      <svg viewBox="3 3 18 18" fill="currentColor" aria-hidden="true" className="h-11 w-11">
        <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
      </svg>
    ),
    links: [{ text: "Hotline : 15684", href: "tel:15684" }],
  },
  {
    title: "Location",
    icon: (
      <svg viewBox="5 2 14 20" fill="currentColor" aria-hidden="true" className="h-11 w-[1.9375rem]">
        <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
      </svg>
    ),
    links: [
      { text: "Head Quarters", href: locations.hq.mapsUrl, external: true },
      { text: "Factory, 10th of Ramadan Badr Road", href: locations.factory.mapsUrl, external: true },
    ],
    small: true,
  },
];

const fieldLabel = "mb-3 block font-brand text-lg font-semibold uppercase leading-tight text-white";
const fieldInput =
  "block w-full bg-[#797a7c] px-3 text-base text-white outline-none ring-1 ring-transparent transition [color-scheme:dark] focus:ring-white/70";

// The date box looks empty like the others until it's used: the browser's
// "mm/dd/yyyy" is hidden while there is no date, and its calendar button is
// stretched, invisible, over the whole box so a click anywhere opens it.
const dateInput =
  "relative cursor-pointer [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";
const dateInputEmpty = "not-focus:[&::-webkit-datetime-edit]:opacity-0";

// The short fields, two to a row on wide screens; "wide" ones span the row.
const formFields = [
  { name: "firstName", label: "First Name", type: "text", autoComplete: "given-name" },
  { name: "lastName", label: "Last Name", type: "text", autoComplete: "family-name" },
  { name: "email", label: "Email Address", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone Number", type: "tel", autoComplete: "tel" },
  { name: "location", label: "Location", type: "text", autoComplete: "address-level2" },
  { name: "date", label: "Date", type: "date" },
  { name: "subject", label: "Subject", type: "text", wide: true },
] as const;

const FindUsPage = () => {
  // Links like the Resources page's "Request a Catalog" pass ?subject= to
  // start the message with what the visitor is asking for.
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    location: "",
    date: "",
    subject: searchParams.get("subject") ?? "",
    message: "",
  }));

  const update = (field: keyof typeof form) => (value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // There's no mail service on the backend yet, so "Submit" opens the
  // visitor's own email app with the message already addressed and filled in.
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { firstName, lastName, email, phone, location, date, subject, message } = form;
    const name = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!name || !email.trim() || !message.trim()) {
      showErrorToast("Please fill in your name, email and details.");
      return;
    }
    const extras = [
      phone.trim() && `Phone: ${phone.trim()}`,
      location.trim() && `Location: ${location.trim()}`,
      date && `Date: ${date}`,
    ].filter(Boolean);
    const body = [`${message.trim()}\n\n— ${name} (${email.trim()})`, ...extras].join("\n");
    const params = new URLSearchParams({
      subject: subject.trim() || `Website message from ${name}`,
      body,
    });
    // URLSearchParams encodes spaces as "+", which mail apps show literally.
    window.location.href = `mailto:${CONTACT_EMAIL}?${params.toString().replace(/\+/g, "%20")}`;
    showSuccessToast("Opening your email app…");
  };

  return (
    <div className={`${HERO_FADE_PAGE} bg-black`}>
      {/* Hero: just the photo. The page's title is in the section below. */}
      <section className="relative h-[22.5rem] md:h-[30rem]">
        {/* The SANIPURE sign sits high on the building (about 13–25% down the
            photo), so the crop leans to the top to keep it in view on wide
            screens. The photo stays bright around the sign, darkens toward the
            title below, then fades out past the bottom of the hero
            (lib/heroFade.ts). */}
        <div className={HERO_FADE_LAYER_RAISED}>
          <img
            src={heroImage}
            alt="The Sanipure factory"
            className="h-full w-full object-cover object-[center_10%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.1)_30%,rgba(0,0,0,0.75)_70%)]" />
        </div>
      </section>

      {/* Title and contact cards | "Let's work together" | form. The three
          columns stack on phones and tablets. */}
      <section className="mx-auto grid max-w-page grid-cols-1 gap-y-14 px-6 py-16 md:py-20 lg:grid-cols-[15rem_auto_minmax(0,1fr)] lg:items-center lg:gap-x-12 xl:grid-cols-[17.375rem_auto_minmax(0,1fr)] xl:gap-x-14">
        <RevealSection>
          <div className="relative w-fit lg:w-full">
            <h1 className="font-brand text-4xl font-semibold uppercase leading-tight text-white xl:text-5xl">
              Contact Us
            </h1>
            <p className="mt-2 font-brand text-2xl font-semibold uppercase leading-tight text-white xl:text-[1.7rem]">
              We'd love to hear
              <br />
              what you think
            </p>
            <span
              aria-hidden="true"
              className="absolute -right-7 -bottom-3 -top-1 w-[0.3125rem] bg-sani-500 lg:-right-6 xl:-right-8"
            />
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3 lg:grid-cols-1">
            {contactInfo.map((item) => (
              <div key={item.title} className="min-h-[11.375rem] rounded-lg bg-[#797a7c] px-3 py-5">
                <div className="flex h-11 items-center text-white">{item.icon}</div>
                <h2 className="mt-3 font-brand text-[1.7rem] font-semibold uppercase leading-tight text-sani-500">
                  {item.title}
                </h2>
                <div className={`flex flex-col ${item.small ? "gap-0.5" : "mt-1"}`}>
                  {item.links.map((link) => (
                    <a
                      key={link.text}
                      href={link.href}
                      {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}
                      className={`w-fit max-w-full break-words font-brand font-semibold leading-snug text-white underline-offset-4 hover:underline ${
                        item.small ? "text-base" : "text-xl"
                      }`}
                    >
                      {link.text}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </RevealSection>

        <WorkTogetherTitle />

        <RevealSection>
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 xl:gap-x-12">
              {formFields.map((field) => (
                <div key={field.name} className={"wide" in field ? "sm:col-span-2" : undefined}>
                  <label htmlFor={`contact-${field.name}`} className={fieldLabel}>
                    {field.label}
                  </label>
                  <input
                    id={`contact-${field.name}`}
                    type={field.type}
                    autoComplete={"autoComplete" in field ? field.autoComplete : undefined}
                    value={form[field.name]}
                    onChange={(e) => update(field.name)(e.target.value)}
                    className={`${fieldInput} h-[2.625rem] rounded-lg ${
                      field.type === "date" ? `${dateInput} ${form.date ? "" : dateInputEmpty}` : ""
                    }`}
                  />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label htmlFor="contact-message" className={fieldLabel}>
                  Details
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => update("message")(e.target.value)}
                  className={`${fieldInput} resize-y rounded-2xl py-2.5`}
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-6 h-[2.6875rem] w-full cursor-pointer rounded-xl border-[0.1875rem] border-[#797a7c] font-brand text-xl font-semibold uppercase leading-none text-sani-500 transition-colors hover:border-sani-500 hover:bg-sani-500 hover:text-black"
            >
              Submit
            </button>
          </form>
        </RevealSection>
      </section>

      <div className="mx-auto max-w-page px-6">
        <hr className="border-white/60" />
      </div>
    </div>
  );
};

export default FindUsPage;
