import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ChevronDown, ExternalLink, ShieldAlert } from "lucide-react";
import { Layout } from "../components/Layout";
import {
  BRAND,
  FAQS,
  FOUR_STEPS,
  HERO_CONTENT,
  PACKAGES,
  SCOPE_LISTS,
  SHOWCASE_LMS,
} from "../content/landing";

export function LandingPage() {
  return (
    <Layout>
      {/* Hero */}
      <section
        className="border-b"
        style={{
          borderColor: "var(--ta-border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--ta-surface-tint) 65%, transparent) 0%, transparent 100%)",
        }}
      >
        <div className="max-w-[1180px] mx-auto px-4 sm:px-5 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span
              className="inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-semibold"
              style={{
                backgroundColor: "var(--ta-accent)",
                color: "#193E38",
              }}
            >
              {HERO_CONTENT.badge}
            </span>

            <h1 className="text-[32px] sm:text-[46px] font-extrabold leading-[1.14] m-0">
              {HERO_CONTENT.titleLine1}
              <br />
              <span style={{ color: "var(--ta-primary)" }}>
                {HERO_CONTENT.titleLine2}
              </span>
            </h1>

            <p
              className="text-lg leading-relaxed max-w-xl m-0"
              style={{ color: "var(--ta-ink-sub)" }}
            >
              {HERO_CONTENT.subtitle}
            </p>

            {/* Hàng nút "Tôi là" */}
            <div className="space-y-2.5">
              <p className="text-base font-semibold m-0">
                {HERO_CONTENT.groupPrompt}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {HERO_CONTENT.groups.map((g) => (
                  <Link
                    key={g.id}
                    to={`/chat?nhom=${g.id}`}
                    className="min-h-[44px] px-4 rounded-full border-2 inline-flex items-center font-semibold text-[15px] no-underline transition-colors"
                    style={{
                      borderColor: "var(--ta-primary)",
                      backgroundColor: "var(--ta-surface)",
                      color: "var(--ta-primary)",
                    }}
                  >
                    {g.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* 1 CTA chính + 1 CTA phụ */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/chat"
                className="ta-btn-primary px-6 py-3 text-[17px] inline-flex items-center gap-2 no-underline"
              >
                <span>{HERO_CONTENT.ctaPrimary}</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#san-pham"
                className="ta-btn-outline px-6 py-3 text-[17px] inline-flex items-center no-underline"
              >
                {HERO_CONTENT.ctaSecondary}
              </a>
            </div>

            <p className="text-[15px] m-0" style={{ color: "var(--ta-ink-sub)" }}>
              {HERO_CONTENT.authorNote}
            </p>
          </div>

          {/* Ví dụ ý tưởng thật -> kết quả */}
          <div className="lg:col-span-5">
            <div className="ta-card p-6 space-y-5">
              <div className="space-y-2.5">
                <p
                  className="text-xs font-bold uppercase tracking-wider m-0"
                  style={{ color: "var(--ta-primary)" }}
                >
                  Ví dụ một ý tưởng thật
                </p>
                <div
                  className="rounded-xl p-4 text-[16px] leading-relaxed font-medium"
                  style={{ backgroundColor: "var(--ta-surface-soft)" }}
                >
                  {HERO_CONTENT.exampleQuote}
                </div>
              </div>

              <div className="space-y-2.5">
                <p
                  className="text-xs font-bold uppercase tracking-wider m-0"
                  style={{ color: "var(--ta-primary)" }}
                >
                  Bản phác thảo nhận lại
                </p>
                <div className="divide-y" style={{ borderColor: "var(--ta-border)" }}>
                  {HERO_CONTENT.exampleSpecs.map((row) => (
                    <div
                      key={row.label}
                      className="py-2.5 flex items-start justify-between gap-3 text-[15px]"
                      style={{ borderColor: "var(--ta-border)" }}
                    >
                      <span style={{ color: "var(--ta-ink-sub)" }}>
                        {row.label}
                      </span>
                      <strong className="text-right">{row.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 bước không đặt cọc */}
      <section id="cach-lam" className="max-w-[1180px] mx-auto px-4 sm:px-5 py-14 sm:py-16">
        <div className="max-w-2xl space-y-2 mb-8">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold leading-tight m-0">
            4 bước, không đặt cọc
          </h2>
          <p className="text-base sm:text-lg m-0" style={{ color: "var(--ta-ink-sub)" }}>
            Không đăng ký tài khoản, không trả trước. Bạn chỉ thanh toán 1 lần khi đã dùng thử và nghiệm thu công cụ.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 list-none p-0 m-0">
          {FOUR_STEPS.map((step) => (
            <li key={step.number} className="ta-card p-6 space-y-3">
              <span
                className="w-11 h-11 rounded-full inline-flex items-center justify-center font-extrabold text-white text-base"
                style={{ backgroundColor: "var(--ta-primary)" }}
              >
                {step.number}
              </span>
              <h3 className="text-xl font-bold m-0">{step.title}</h3>
              <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                {step.desc}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Showcase LMS (khối tối gradient TA Tech Academy) */}
      <section id="san-pham" className="ta-dark-block">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-5 py-14 sm:py-16 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-[28px] sm:text-[36px] font-extrabold leading-tight m-0">
              Sản phẩm thật, đang dùng hằng ngày
            </h2>
            <p className="text-base sm:text-lg text-white/80 m-0">
              {SHOWCASE_LMS.intro}
            </p>
          </div>

          <div className="rounded-2xl p-6 sm:p-8 border border-white/15 bg-white/5 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-6 aspect-[16/10] rounded-xl border border-white/15 bg-black/20 flex items-center justify-center p-6 text-center text-white/80 text-sm">
              {SHOWCASE_LMS.imageFallback}
            </div>
            <div className="lg:col-span-6 space-y-4">
              <p
                className="text-xs font-bold uppercase tracking-wider m-0"
                style={{ color: "var(--ta-accent)" }}
              >
                {SHOWCASE_LMS.eyebrow}
              </p>
              <h3 className="text-2xl sm:text-[28px] font-extrabold m-0">
                {SHOWCASE_LMS.title}
              </h3>
              <p className="text-base text-white/85 m-0">{SHOWCASE_LMS.desc}</p>
              <ul className="space-y-2 text-base text-white/90 pl-5 m-0">
                {SHOWCASE_LMS.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div className="pt-2">
                <a
                  href={BRAND.lmsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[48px] px-5 rounded-[10px] font-bold inline-flex items-center gap-2 no-underline"
                  style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
                >
                  <span>{SHOWCASE_LMS.cta}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bảng giá 3 gói + Nhận/Chưa nhận */}
      <section id="bang-gia" className="max-w-[1180px] mx-auto px-4 sm:px-5 py-14 sm:py-16 space-y-8">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold leading-tight m-0">
            3 gói, giá rõ trước khi làm
          </h2>
          <p className="text-base sm:text-lg m-0" style={{ color: "var(--ta-ink-sub)" }}>
            Giá chính xác nằm trong bản phác thảo. Không đặt cọc: thanh toán 1 lần khi nghiệm thu.{" "}
            <strong>Vượt số vòng góp ý của gói: 20% giá gói mỗi vòng, tối thiểu 200.000 đ.</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="ta-card p-6 sm:p-7 flex flex-col justify-between gap-5"
              style={
                pkg.featured
                  ? {
                      borderWidth: "2px",
                      borderColor: "var(--ta-primary)",
                      backgroundColor: "var(--ta-surface-tint)",
                    }
                  : undefined
              }
            >
              <div className="space-y-2.5">
                {"badge" in pkg && pkg.badge && (
                  <span
                    className="inline-block text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--ta-primary)" }}
                  >
                    {pkg.badge}
                  </span>
                )}
                <h3 className="text-2xl font-extrabold m-0">{pkg.name}</h3>
                <p
                  className="text-[30px] font-extrabold leading-tight m-0"
                  style={{ color: "var(--ta-primary)" }}
                >
                  {pkg.price}
                </p>
                <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
                  {pkg.desc}
                </p>
              </div>
              <div
                className="pt-4 border-t text-[15px] font-semibold"
                style={{ borderColor: "var(--ta-border)" }}
              >
                {pkg.rounds}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div
            className="rounded-2xl p-6 space-y-3 border"
            style={{
              backgroundColor: "var(--ta-surface-soft)",
              borderColor: "var(--ta-border)",
            }}
          >
            <h3 className="text-xl font-bold flex items-center gap-2 m-0">
              <CheckCircle2
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ta-primary)" }}
              />
              <span>Nhận làm</span>
            </h3>
            <ul className="space-y-2 text-base p-0 list-none m-0" style={{ color: "var(--ta-ink-sub)" }}>
              {SCOPE_LISTS.accepted.map((item) => (
                <li key={item.group}>
                  <strong style={{ color: "var(--ta-ink)" }}>{item.group}:</strong>{" "}
                  {item.items}
                </li>
              ))}
            </ul>
          </div>

          <div
            className="rounded-2xl p-6 space-y-3 border"
            style={{
              backgroundColor: "var(--ta-surface-soft)",
              borderColor: "var(--ta-border)",
            }}
          >
            <h3 className="text-xl font-bold flex items-center gap-2 m-0">
              <ShieldAlert
                className="w-5 h-5 shrink-0"
                style={{ color: "var(--ta-warn)" }}
              />
              <span>Chưa nhận</span>
            </h3>
            <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
              {SCOPE_LISTS.notAccepted}
            </p>
          </div>
        </div>
      </section>

      {/* Hỏi đáp (6 câu) */}
      <section
        id="hoi-dap"
        className="border-t py-14 sm:py-16"
        style={{
          borderColor: "var(--ta-border)",
          backgroundColor: "var(--ta-surface-soft)",
        }}
      >
        <div className="max-w-[820px] mx-auto px-4 sm:px-5 space-y-6">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold leading-tight m-0">
            Hỏi đáp
          </h2>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => (
              <details
                key={faq.q}
                open={idx === 0}
                className="ta-card p-5 group"
              >
                <summary className="list-none cursor-pointer flex items-center justify-between gap-4 font-bold text-[17px]">
                  <span>{faq.q}</span>
                  <ChevronDown className="w-5 h-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p
                  className="text-base mt-3 pt-3 border-t m-0"
                  style={{
                    borderColor: "var(--ta-border)",
                    color: "var(--ta-ink-sub)",
                  }}
                >
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
}
