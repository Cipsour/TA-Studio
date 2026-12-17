import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
import { BRAND, FINAL_CTA } from "../content/landing";

interface LayoutProps {
  children: ReactNode;
  hideFooter?: boolean;
}

export function Layout({ children, hideFooter = false }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const isHome = location.pathname === "/";
  // Trang có token riêng của khách hoặc trang quản trị: không cho máy tìm kiếm lập chỉ mục.
  const isPublicPage = isHome || location.pathname === "/chinh-sach";

  return (
    <div className="min-h-screen flex flex-col">
      {!isPublicPage && <meta name="robots" content="noindex, nofollow" />}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--ta-surface) 92%, transparent)",
          borderColor: "var(--ta-border)",
        }}
      >
        <div className="max-w-[1180px] mx-auto px-4 sm:px-5 h-[68px] flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 no-underline shrink-0"
            style={{ color: "var(--ta-ink)" }}
          >
            <span
              className="w-10 h-10 rounded-[10px] flex items-center justify-center font-extrabold text-[15px] text-white shrink-0"
              style={{ backgroundColor: "var(--ta-primary)" }}
            >
              TA
            </span>
            <span className="flex flex-col leading-tight">
              <span className="font-extrabold text-lg tracking-tight">
                {BRAND.name}
              </span>
              <span
                className="text-xs font-medium hidden sm:inline"
                style={{ color: "var(--ta-ink-sub)" }}
              >
                {BRAND.parent}
              </span>
            </span>
          </Link>

          <nav
            aria-label="Menu chính"
            className="hidden md:flex items-center gap-5 text-[15px] font-medium"
          >
            <a
              href={isHome ? "#san-pham" : "/#san-pham"}
              className="whitespace-nowrap py-2 hover:underline"
              style={{ color: "var(--ta-ink)" }}
            >
              Đã làm
            </a>
            <a
              href={isHome ? "#cach-lam" : "/#cach-lam"}
              className="whitespace-nowrap py-2 hover:underline"
              style={{ color: "var(--ta-ink)" }}
            >
              Cách làm
            </a>
            <a
              href={isHome ? "#bang-gia" : "/#bang-gia"}
              className="whitespace-nowrap py-2 hover:underline"
              style={{ color: "var(--ta-ink)" }}
            >
              Giá
            </a>
            <a
              href={isHome ? "#hoi-dap" : "/#hoi-dap"}
              className="whitespace-nowrap py-2 hover:underline"
              style={{ color: "var(--ta-ink)" }}
            >
              Hỏi đáp
            </a>
            <Link
              to="/chinh-sach"
              className="whitespace-nowrap py-2 hover:underline"
              style={{ color: "var(--ta-ink)" }}
            >
              Chính sách
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? "Chuyển nền sáng" : "Chuyển nền tối"}
              className="ta-btn-outline w-11 h-11 hidden sm:flex items-center justify-center cursor-pointer"
            >
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            <Link
              to="/chat"
              className="ta-btn-primary px-4 sm:px-5 inline-flex items-center justify-center text-[15px] whitespace-nowrap no-underline"
            >
              Kể ý tưởng
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Mở menu"
              aria-expanded={menuOpen}
              className="md:hidden ta-btn-outline w-11 h-11 flex items-center justify-center cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            className="md:hidden border-t px-4 py-3 flex flex-col gap-1"
            style={{
              backgroundColor: "var(--ta-surface)",
              borderColor: "var(--ta-border)",
            }}
          >
            <a
              href={isHome ? "#san-pham" : "/#san-pham"}
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center font-medium"
              style={{ color: "var(--ta-ink)" }}
            >
              Đã làm
            </a>
            <a
              href={isHome ? "#cach-lam" : "/#cach-lam"}
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center font-medium"
              style={{ color: "var(--ta-ink)" }}
            >
              Cách làm (3 bước)
            </a>
            <a
              href={isHome ? "#bang-gia" : "/#bang-gia"}
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center font-medium"
              style={{ color: "var(--ta-ink)" }}
            >
              Giá
            </a>
            <a
              href={isHome ? "#hoi-dap" : "/#hoi-dap"}
              onClick={() => setMenuOpen(false)}
              className="min-h-[44px] flex items-center font-medium"
              style={{ color: "var(--ta-ink)" }}
            >
              Hỏi đáp
            </a>
            <Link
              to="/chinh-sach"
              className="min-h-[44px] flex items-center font-medium"
              style={{ color: "var(--ta-ink)" }}
            >
              Chính sách & dữ liệu
            </Link>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="sm:hidden min-h-[44px] flex items-center gap-2 font-medium bg-transparent border-0 p-0 cursor-pointer text-left text-base"
              style={{ color: "var(--ta-ink)" }}
            >
              {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              {dark ? "Nền sáng" : "Nền tối"}
            </button>
            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] flex items-center font-semibold"
              style={{ color: "var(--ta-primary)" }}
            >
              {BRAND.zaloLabel} ↗
            </a>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {!hideFooter && (
        <footer className="ta-dark-block mt-16">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-5 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-2xl sm:text-[28px] font-extrabold leading-snug m-0">
                {FINAL_CTA.title}
              </p>
              <p className="text-lg text-white/85 m-0">{FINAL_CTA.subtitle}</p>
              <p className="text-base text-white/70 m-0">
                {BRAND.name} thuộc {BRAND.parent} · {BRAND.domain}
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-sm text-white/75">
                <Link to="/chinh-sach" className="underline text-white/85">
                  Chính sách góp ý & bảo vệ dữ liệu
                </Link>
                <Link to="/admin/dang-nhap" className="underline text-white/70">
                  Quản trị
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/chat"
                className="min-h-[48px] px-6 rounded-[10px] font-bold inline-flex items-center justify-center no-underline"
                style={{ backgroundColor: "var(--ta-accent)", color: "#193E38" }}
              >
                {FINAL_CTA.cta}
              </Link>
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noreferrer"
                className="min-h-[48px] px-6 rounded-[10px] font-semibold inline-flex items-center justify-center border-2 border-white/80 text-white no-underline hover:bg-white/10"
              >
                {BRAND.zaloLabel}
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
