import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, ExternalLink, ImageIcon, X } from "lucide-react";
import { Layout } from "../components/Layout";
import {
  BRAND,
  FAQS,
  HERO_CONTENT,
  PRICING_CONTENT,
  SHOWCASE_CONTENT,
  STEPS_CONTENT,
  USE_CASES_CONTENT,
} from "../content/landing";

const CONTAINER = "max-w-[1180px] mx-auto px-4 sm:px-5";
const H2 = "text-[28px] sm:text-[40px] font-extrabold leading-[1.15] m-0";
const EYEBROW = "text-sm font-bold uppercase tracking-wider m-0";

function PhotoSlot({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 p-6 text-center text-[15px] ${className}`}
      style={{
        borderColor: "var(--ta-border)",
        backgroundColor: "var(--ta-surface-soft)",
        color: "var(--ta-ink-sub)",
      }}
    >
      <ImageIcon className="w-8 h-8" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function LandingPage() {
  return (
    <Layout>
      {/* Hero: giọng cá nhân, 1 CTA chính */}
      <section className={`${CONTAINER} pt-10 pb-14 sm:pt-16 sm:pb-20`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className={EYEBROW} style={{ color: "var(--ta-primary)" }}>
              {HERO_CONTENT.eyebrow}
            </p>
            <h1 className="text-[34px] sm:text-[52px] font-extrabold leading-[1.12] m-0">
              {HERO_CONTENT.titleBefore}
              <mark
                className="px-1.5 rounded-md"
                style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
              >
                {HERO_CONTENT.titleMark}
              </mark>
              {HERO_CONTENT.titleAfter}
            </h1>
            <p
              className="text-lg leading-relaxed max-w-xl m-0"
              style={{ color: "var(--ta-ink-sub)" }}
            >
              {HERO_CONTENT.intro}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/chat"
                className="ta-btn-primary px-6 py-3 text-[17px] inline-flex items-center gap-2 no-underline"
              >
                <span>{HERO_CONTENT.ctaPrimary}</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </Link>
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="ta-btn-outline px-6 py-3 text-[17px] inline-flex items-center no-underline"
              >
                {HERO_CONTENT.ctaZalo}
              </a>
            </div>
            <dl
              className="grid grid-cols-3 gap-4 pt-6 border-t m-0"
              style={{ borderColor: "var(--ta-border)" }}
            >
              {HERO_CONTENT.stats.map((s) => (
                <div key={s.label} className="space-y-1">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="m-0 text-[22px] sm:text-[28px] font-extrabold leading-tight break-words">
                    {s.value}
                  </dd>
                  <dd className="m-0 text-[15px]" style={{ color: "var(--ta-ink-sub)" }}>
                    {s.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="lg:col-span-5 m-0 space-y-3">
            <PhotoSlot label={HERO_CONTENT.photoPlaceholder} className="aspect-[4/5]" />
            <figcaption className="text-[15px] italic" style={{ color: "var(--ta-ink-sub)" }}>
              {HERO_CONTENT.photoCaption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Việc mình hay được nhờ (khối tối) */}
      <section className="ta-dark-block">
        <div className={`${CONTAINER} py-14 sm:py-20 space-y-8`}>
          <div className="max-w-2xl space-y-2">
            <h2 className={H2}>{USE_CASES_CONTENT.title}</h2>
            <p className="text-lg text-white/80 m-0">{USE_CASES_CONTENT.subtitle}</p>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0 m-0">
            {USE_CASES_CONTENT.items.map((c) => (
              <li key={c.who + c.pain}>
                <Link
                  to={`/chat?nhom=${c.group}`}
                  className="h-full rounded-2xl p-6 border border-white/15 bg-white/5 hover:bg-white/10 flex flex-col gap-3 no-underline text-white transition-colors"
                >
                  <span className="text-sm font-bold" style={{ color: "var(--ta-accent)" }}>
                    {c.who}
                  </span>
                  <span className="text-[17px] leading-relaxed">“{c.pain}”</span>
                  <span className="text-base text-white/80 mt-auto">→ {c.result}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/chat"
                className="h-full rounded-2xl p-6 flex flex-col gap-3 no-underline"
                style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
              >
                <span className="text-sm font-bold">{USE_CASES_CONTENT.ownCase.who}</span>
                <span className="text-[17px] leading-relaxed">{USE_CASES_CONTENT.ownCase.text}</span>
                <span className="mt-auto font-bold inline-flex items-center gap-1.5">
                  {USE_CASES_CONTENT.ownCase.cta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </section>

      {/* Đã làm, đang dùng thật */}
      <section id="san-pham" className={`${CONTAINER} py-14 sm:py-20 space-y-10`}>
        <div className="max-w-2xl space-y-2">
          <p className={EYEBROW} style={{ color: "var(--ta-primary)" }}>
            {SHOWCASE_CONTENT.eyebrow}
          </p>
          <h2 className={H2}>{SHOWCASE_CONTENT.title}</h2>
          <p className="text-lg m-0" style={{ color: "var(--ta-ink-sub)" }}>
            {SHOWCASE_CONTENT.subtitle}
          </p>
        </div>
        <div className="space-y-12">
          {SHOWCASE_CONTENT.items.map((item, idx) => (
            <article
              key={item.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center"
            >
              <PhotoSlot
                label={item.imagePlaceholder}
                className={`aspect-[16/10] lg:col-span-7 ${idx % 2 === 1 ? "lg:order-2" : ""}`}
              />
              <div className="lg:col-span-5 space-y-3">
                <p
                  className="text-sm font-semibold m-0 inline-flex items-center gap-2"
                  style={{ color: item.live ? "var(--ta-primary)" : "var(--ta-warn)" }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: "currentColor" }}
                    aria-hidden="true"
                  />
                  {item.status}
                </p>
                <h3 className="text-2xl sm:text-[28px] font-extrabold m-0">{item.title}</h3>
                <p className="text-base sm:text-[17px] m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  {item.desc}
                </p>
                {"metrics" in item && item.metrics && (
                  <p className="text-[15px] font-semibold m-0">{item.metrics}</p>
                )}
                {"link" in item && item.link && (
                  <a
                    href={item.link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="ta-btn-outline px-5 inline-flex items-center gap-2 no-underline"
                  >
                    {item.link.label}
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Ba bước */}
      <section
        id="cach-lam"
        className="border-y py-14 sm:py-20"
        style={{ borderColor: "var(--ta-border)", backgroundColor: "var(--ta-surface-soft)" }}
      >
        <div className={`${CONTAINER} space-y-8`}>
          <div className="max-w-2xl space-y-2">
            <p className={EYEBROW} style={{ color: "var(--ta-primary)" }}>
              {STEPS_CONTENT.eyebrow}
            </p>
            <h2 className={H2}>{STEPS_CONTENT.title}</h2>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 list-none p-0 m-0">
            {STEPS_CONTENT.items.map((step) => (
              <li key={step.number} className="space-y-3 pt-5 border-t-2" style={{ borderColor: "var(--ta-primary)" }}>
                <span
                  className="text-[40px] font-extrabold leading-none"
                  style={{ color: "var(--ta-primary)" }}
                  aria-hidden="true"
                >
                  {step.number}
                </span>
                <h3 className="text-xl font-bold m-0">
                  <span className="sr-only">Bước {step.number}: </span>
                  {step.title}
                </h3>
                <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Giá: 3 hàng + nhận / không nhận */}
      <section id="bang-gia" className={`${CONTAINER} py-14 sm:py-20 space-y-8`}>
        <div className="max-w-2xl space-y-2">
          <p className={EYEBROW} style={{ color: "var(--ta-primary)" }}>
            {PRICING_CONTENT.eyebrow}
          </p>
          <h2 className={H2}>{PRICING_CONTENT.title}</h2>
          <p className="text-lg m-0" style={{ color: "var(--ta-ink-sub)" }}>
            {PRICING_CONTENT.subtitle}
          </p>
        </div>

        <ul className="ta-card divide-y list-none p-0 m-0 overflow-hidden">
          {PRICING_CONTENT.packages.map((pkg) => (
            <li
              key={pkg.id}
              className="p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8"
              style={{
                borderColor: "var(--ta-border)",
                backgroundColor: pkg.featured ? "var(--ta-surface-tint)" : undefined,
              }}
            >
              <div className="sm:flex-1 space-y-1.5">
                <h3 className="text-xl sm:text-2xl font-extrabold m-0">{pkg.name}</h3>
                <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  {pkg.desc}
                </p>
              </div>
              <p
                className="text-[26px] sm:text-[30px] font-extrabold leading-tight m-0 sm:text-right sm:min-w-[180px]"
                style={{ color: "var(--ta-primary)" }}
              >
                {pkg.price}
              </p>
            </li>
          ))}
        </ul>
        <p className="text-base font-semibold m-0">{PRICING_CONTENT.note}</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="ta-card p-6 space-y-2">
            <h3 className="text-xl font-bold flex items-center gap-2 m-0">
              <Check className="w-5 h-5 shrink-0" style={{ color: "var(--ta-primary)" }} aria-hidden="true" />
              {PRICING_CONTENT.accepted.title}
            </h3>
            <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
              {PRICING_CONTENT.accepted.text}
            </p>
          </div>
          <div className="ta-card p-6 space-y-2">
            <h3 className="text-xl font-bold flex items-center gap-2 m-0">
              <X className="w-5 h-5 shrink-0" style={{ color: "var(--ta-warn)" }} aria-hidden="true" />
              {PRICING_CONTENT.notAccepted.title}
            </h3>
            <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
              {PRICING_CONTENT.notAccepted.text}
            </p>
          </div>
        </div>
      </section>

      {/* Hỏi đáp */}
      <section id="hoi-dap" className="max-w-[820px] mx-auto px-4 sm:px-5 pb-6 space-y-6">
        <h2 className={H2}>Hỏi đáp</h2>
        <div className="divide-y border-y" style={{ borderColor: "var(--ta-border)" }}>
          {FAQS.map((faq) => (
            <details key={faq.q} className="group py-2" style={{ borderColor: "var(--ta-border)" }}>
              <summary className="list-none cursor-pointer min-h-[44px] py-2 flex items-center justify-between gap-4 font-bold text-[17px]">
                <span>{faq.q}</span>
                <ChevronDown
                  className="w-5 h-5 shrink-0 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="text-base pb-3 m-0" style={{ color: "var(--ta-ink-sub)" }}>
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </Layout>
  );
}
