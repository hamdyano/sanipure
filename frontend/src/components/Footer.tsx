import { Link } from "react-router-dom";
import logo from "../assets/RGB_Logo_400_White.png";

const navigationLinks = [
  { label: "Home", to: "/" },
  { label: "Who We Are", to: "/who-we-are" },
  { label: "Products", to: "/products" },
  { label: "Projects", to: "/projects" },
];

const quickLinks = [
  { label: "News", to: "/news" },
  { label: "Resources", to: "/resources" },
  { label: "Contact Us", to: "/contact-us" },
];

const productLinks = [
  { label: "Bathroom Collections", to: "/products/bathroom-collection" },
  { label: "Toilets", to: "/products/toilets" },
  { label: "Washbasins", to: "/products/washbasins" },
  { label: "Bathtubs", to: "/products/bathtubs" },
  { label: "Shower Trays", to: "/products/bathtubs" },
  { label: "Public Toilets", to: "/products/public-bathrooms" },
  { label: "Accessories", to: "/products/accessories" },
];

const contactDetails = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.9 21 3 13.1 3 3.6c0-.6.4-1 1-1h3.6c.6 0 1 .4 1 1 0 1.2.2 2.5.6 3.6.1.4 0 .8-.2 1L6.6 10.8Z" />
      </svg>
    ),
    label: "15684",
    description: "Call our hotline for support and product inquiries.",
    href: "tel:15684",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h17A1.5 1.5 0 0 1 22 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5v-13Zm2.2.5 7.3 5.6a.8.8 0 0 0 1 0L19.8 6H4.2Z" />
      </svg>
    ),
    label: "info@sanipure-eg.com",
    description: "Send us your questions and we'll get back to you.",
    href: "mailto:info@sanipure-eg.com",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
      </svg>
    ),
    label: "Factory Location",
    description: "Visit our production facility to see how our products are made.",
    href: "https://maps.app.goo.gl/YC6qkUwULUoKTP359",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M12 2a7 7 0 0 0-7 7c0 5.3 7 13 7 13s7-7.7 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
      </svg>
    ),
    label: "Head Quarters' Location",
    description: "Visit our head office for partnership and business inquiries.",
    href: "https://maps.app.goo.gl/SH1X8QyuMLeNyZ3J9",
  },
];

const socialLinks = [
  {
    label: "Facebook",
    href: "http://www.facebook.com/sanipure.eg",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M13.5 21v-7.5H16l.5-3h-3V8.4c0-.9.3-1.5 1.6-1.5H16.5V4.2C16.2 4.1 15.3 4 14.2 4c-2.3 0-3.9 1.4-3.9 4v2.5H7.8v3h2.5V21h3.2Z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "http://www.instagram.com/sanipure.eg",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6Zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2Zm6.1-8.1a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM21.9 7.4a5.5 5.5 0 0 0-1.5-3.9 5.5 5.5 0 0 0-3.9-1.5c-1.5-.1-6.1-.1-7.6 0a5.5 5.5 0 0 0-3.9 1.5 5.5 5.5 0 0 0-1.5 3.9c-.1 1.5-.1 6.1 0 7.6a5.5 5.5 0 0 0 1.5 3.9 5.5 5.5 0 0 0 3.9 1.5c1.5.1 6.1.1 7.6 0a5.5 5.5 0 0 0 3.9-1.5 5.5 5.5 0 0 0 1.5-3.9c.1-1.5.1-6.1 0-7.6Zm-1.9 9.2a3.1 3.1 0 0 1-1.8 1.8c-1.2.5-4.2.4-5.6.4s-4.3.1-5.6-.4a3.1 3.1 0 0 1-1.8-1.8c-.5-1.2-.4-4.2-.4-5.6s-.1-4.3.4-5.6A3.1 3.1 0 0 1 7 3.6c1.2-.5 4.2-.4 5.6-.4s4.3-.1 5.6.4a3.1 3.1 0 0 1 1.8 1.8c.5 1.2.4 4.2.4 5.6s.1 4.3-.4 5.6Z" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/@sanipureeg",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M21.6 7.6a2.7 2.7 0 0 0-1.9-1.9C18 5.2 12 5.2 12 5.2s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.6 28 28 0 0 0 2 12a28 28 0 0 0 .4 4.4 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.3-1.5.4-3 .4-4.4a28 28 0 0 0-.4-4.4ZM10 15V9l5.2 3-5.2 3Z" />
      </svg>
    ),
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@sanipure.eg",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M16.6 5.82c-.9-.78-1.4-1.9-1.46-3.07h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/sanipure-eg/",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.5 20h-3.38v-6.2c0-1.48-.03-3.38-2.06-3.38-2.07 0-2.39 1.62-2.39 3.28V20H9.3V8.5h3.24v1.57h.05c.45-.86 1.56-1.77 3.21-1.77 3.43 0 4.7 2.26 4.7 5.2V20Z" />
      </svg>
    ),
  },
  {
    label: "Pinterest",
    href: "https://www.pinterest.com/sanipureeg/",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
        <path d="M12 2C6.5 2 3 5.8 3 10c0 3.2 1.9 5.9 4.7 7-.06-.6-.12-1.5.03-2.2.14-.6.9-3.9.9-3.9s-.23-.47-.23-1.16c0-1.1.63-1.9 1.42-1.9.67 0 1 .5 1 1.1 0 .67-.43 1.68-.65 2.6-.19.79.4 1.43 1.17 1.43 1.4 0 2.48-1.48 2.48-3.6 0-1.88-1.35-3.2-3.28-3.2-2.23 0-3.54 1.67-3.54 3.4 0 .67.26 1.39.58 1.78a.24.24 0 0 1 .06.23c-.06.27-.21.85-.24.97-.04.16-.13.19-.3.12-1.11-.52-1.8-2.13-1.8-3.43 0-2.8 2.03-5.37 5.86-5.37 3.08 0 5.47 2.19 5.47 5.13 0 3.06-1.93 5.52-4.61 5.52-.9 0-1.75-.47-2.04-1.02l-.55 2.11c-.2.77-.74 1.73-1.1 2.32.83.26 1.7.4 2.62.4 5.5 0 9.5-3.8 9.5-9 0-4.2-3.5-8-9-8Z" />
      </svg>
    ),
  },
];

const FooterColumn = ({
  title,
  links,
}: {
  title: string;
  links: { label: string; to: string }[];
}) => (
  <div>
    <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-white">
      {title}
    </h3>
    <ul className="mt-6 space-y-3">
      {links.map((link) => (
        <li key={link.label} className="flex items-center gap-2">
          <span className="h-1 w-1 rounded-full bg-white/50" />
          <Link
            to={link.to}
            className="text-sm text-white/70 hover:text-white transition-colors"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const Footer = () => {
  return (
    <footer className="bg-black py-16 print:hidden">
      {/* The three link lists sit side by side under the brand from tablet
          width, and beside it on desktops. */}
      <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-12 px-6 sm:grid-cols-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <img src={logo} alt="Sanipure" className="h-8 w-auto" />

          <h2 className="mt-8 text-2xl font-semibold text-white">
          Shaping Spaces Worldwide
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
            Premium sanitary ware and bath fittings for homes, hotels and
            projects across Egypt — built to make every bathroom feel
            considered.
          </p>

          <div className="mt-6 flex items-center gap-2">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="flex h-11 w-11 items-center justify-center text-white/70 hover:text-white transition-colors"
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>

        <FooterColumn title="Navigation" links={navigationLinks} />
        <FooterColumn title="Quick Link" links={quickLinks} />
        <FooterColumn title="Products" links={productLinks} />
      </div>

      <div className="mx-auto mt-16 grid w-full max-w-page grid-cols-1 gap-8 px-6 sm:grid-cols-2 lg:grid-cols-4">
        {contactDetails.map((detail) => (
          <a
            key={detail.label}
            href={detail.href}
            target={detail.href.startsWith("http") ? "_blank" : undefined}
            rel={
              detail.href.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            className="block transition-opacity hover:opacity-80"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center text-white">
                {detail.icon}
              </span>
              <span className="text-base font-semibold text-white">
                {detail.label}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              {detail.description}
            </p>
          </a>
        ))}
      </div>

      <div className="mx-auto mt-16 w-full max-w-page border-t border-white/10 px-6 pt-6">
        <p className="text-xs text-white/50">
          © {new Date().getFullYear()} Sanipure. All rights reserved.
          {/* Required by the licence (CC BY 4.0) of the free DB-IP database the
              server uses to find a visitor's country (backend/src/geo.ts).
              It may be small, but it must stay visible and linked. */}
          <span className="text-white/30">
            {" · "}
            <a
              href="https://db-ip.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[0.6875rem] transition-colors hover:text-white/70"
            >
              IP Geolocation by DB-IP
            </a>
          </span>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
