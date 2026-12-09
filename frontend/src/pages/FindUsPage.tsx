import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import RevealSection from "../components/shared/RevealSection";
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

// The details column beside the form: a heading, then one or more links.
const contactInfo: { title: string; links: { text: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Email Us",
    links: [{ text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }],
  },
  {
    title: "Phone Us",
    links: [{ text: "Hotline 15684", href: "tel:15684" }],
  },
  {
    title: "Visit Us",
    links: [
      { text: "Head Quarters", href: locations.hq.mapsUrl, external: true },
      { text: "Factory, 10th of Ramadan – Badr Road", href: locations.factory.mapsUrl, external: true },
    ],
  },
];

const fieldLabel = "mb-2 block font-brand text-sm font-semibold uppercase text-white";
const fieldInput =
  "w-full bg-[#3a3a3a] px-3 py-2.5 text-sm text-white outline-none ring-1 ring-transparent transition [color-scheme:dark] focus:ring-white/70";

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

  // There's no mail service on the backend yet, so "Send Now" opens the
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
      {/* Hero */}
      <section className="relative flex h-[360px] items-end justify-center pb-10 md:h-[480px] md:pb-14">
        {/* The SANIPURE sign sits high on the building (about 13–25% down the
            photo), so the crop leans to the top to keep it in view on wide
            screens. The photo darkens toward the title and stays bright above
            so the sign still reads, then fades out past the bottom of the hero
            (lib/heroFade.ts). */}
        <div className={HERO_FADE_LAYER_RAISED}>
          <img
            src={heroImage}
            alt="The Sanipure factory"
            className="h-full w-full object-cover object-[center_10%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.15)_20%,rgba(0,0,0,0.75)_45%)]" />
        </div>
        <RevealSection className="relative px-6 text-center">
          <h1 className="font-brand text-4xl font-semibold uppercase text-white md:text-6xl">Contact Us</h1>
          <p className="mt-1 font-brand text-base uppercase text-white/85 md:text-2xl">
            We'd love to hear what you think
          </p>
        </RevealSection>
      </section>

      {/* Contact details + form, as in the design: the details on the left,
          the form on the right, then a rule above the footer. */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 gap-14 px-6 py-16 md:grid-cols-2 md:py-24 lg:gap-20">
        <RevealSection className="flex flex-col gap-12 md:gap-24 md:pl-6 md:pt-1">
          {contactInfo.map((item) => (
            <div key={item.title}>
              <h2 className="font-brand text-2xl font-bold uppercase text-white md:text-3xl">
                {item.title}
              </h2>
              <div className="mt-4 flex flex-col gap-2 md:mt-6">
                {item.links.map((link) => (
                  <a
                    key={link.text}
                    href={link.href}
                    {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}
                    className="w-fit break-words font-brand text-xl font-semibold text-white transition-colors hover:text-white/70 md:text-[1.7rem] md:leading-tight"
                  >
                    {link.text}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </RevealSection>

        <RevealSection>
          <h2 className="font-brand text-3xl font-semibold uppercase text-white md:text-4xl">
            Let's <span className="text-white/75">Work</span> Together
          </h2>

          <form onSubmit={handleSubmit} className="mt-8" noValidate>
            <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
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
                    className={fieldInput}
                  />
                </div>
              ))}
              <div className="sm:col-span-2">
                <label htmlFor="contact-message" className={fieldLabel}>
                  Details
                </label>
                <textarea
                  id="contact-message"
                  rows={8}
                  value={form.message}
                  onChange={(e) => update("message")(e.target.value)}
                  className={`${fieldInput} resize-y`}
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-10 w-full border border-white/70 py-3 font-brand text-xs font-semibold uppercase tracking-wide text-white transition-colors hover:bg-white hover:text-black"
            >
              Submit
            </button>
          </form>
        </RevealSection>
      </section>

      <div className="mx-auto max-w-7xl px-6">
        <hr className="border-white/60" />
      </div>
    </div>
  );
};

export default FindUsPage;
