import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { POLICY_SECTIONS } from "../content/policy";

export function PolicyPage() {
  return (
    <Layout>
      <div className="max-w-[820px] mx-auto px-4 py-12 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold m-0">
            Chính sách góp ý, bảo hành và bảo vệ dữ liệu
          </h1>
          <p className="text-base m-0" style={{ color: "var(--ta-ink-sub)" }}>
            Áp dụng cho mọi dự án thực hiện qua TA Studio (TA Tech Academy).
          </p>
        </div>

        <div className="space-y-4">
          {POLICY_SECTIONS.map((sec) => (
            <section key={sec.title} className="ta-card p-6 space-y-3">
              <h2 className="text-xl font-bold m-0">{sec.title}</h2>
              <ul
                className="space-y-2 pl-5 m-0 text-base"
                style={{ color: "var(--ta-ink-sub)" }}
              >
                {sec.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div>
          <Link
            to="/chat"
            className="ta-btn-primary px-6 inline-flex items-center no-underline"
          >
            Bắt đầu chat kể ý tưởng
          </Link>
        </div>
      </div>
    </Layout>
  );
}
