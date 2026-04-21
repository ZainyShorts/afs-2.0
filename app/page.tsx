"use client"

import Link from "next/link"

export default function LandingPage() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=DM+Sans:wght@300;400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --gold: #B8965A;
          --gold-light: #D4AF7A;
          --gold-dim: rgba(184, 150, 90, 0.15);
          --ink: #0F0E0C;
          --ink-soft: rgba(15, 14, 12, 0.55);
          --paper: #FAF8F4;
          --paper-warm: #F3EFE6;
          --rule: rgba(15, 14, 12, 0.1);
        }

        html, body { height: 100%; }

        .page {
          min-height: 100vh;
          background-color: var(--paper);
          font-family: 'DM Sans', sans-serif;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }

        /* Background grid */
        .bg-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          background-image:
            linear-gradient(var(--rule) 1px, transparent 1px),
            linear-gradient(90deg, var(--rule) 1px, transparent 1px);
          background-size: 80px 80px;
          mask-image: radial-gradient(ellipse 70% 70% at 50% 50%, black 40%, transparent 100%);
        }

        /* Corner ornaments */
        .corner {
          position: absolute;
          width: 120px;
          height: 120px;
          pointer-events: none;
          z-index: 1;
        }
        .corner-tl { top: 32px; left: 32px; }
        .corner-br { bottom: 32px; right: 32px; transform: rotate(180deg); }

        .main {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 80px 24px;
          position: relative;
          z-index: 2;
          text-align: center;
        }

        .eyebrow {
          font-family: 'DM Sans', sans-serif;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.25em;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 28px;
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .eyebrow::before, .eyebrow::after {
          content: '';
          display: block;
          width: 40px;
          height: 1px;
          background: var(--gold);
          opacity: 0.5;
        }

        .title {
          font-family: 'Cormorant Garamond', serif;
          font-size: clamp(52px, 8vw, 96px);
          font-weight: 300;
          line-height: 1;
          color: var(--ink);
          letter-spacing: -0.02em;
          margin-bottom: 8px;
        }

        .title em {
          font-style: italic;
          color: var(--gold);
        }

        .subtitle-line {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin: 32px 0 52px;
        }

        .subtitle-line::before, .subtitle-line::after {
          content: '';
          display: block;
          width: 60px;
          height: 0.5px;
          background: var(--ink);
          opacity: 0.2;
        }

        .subtitle {
          font-family: 'DM Sans', sans-serif;
          font-size: 15px;
          font-weight: 300;
          color: var(--ink-soft);
          letter-spacing: 0.03em;
        }

        .cta-link {
          display: inline-flex;
          align-items: center;
          gap: 14px;
          background: var(--ink);
          color: var(--paper);
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          text-decoration: none;
          padding: 18px 44px;
          border-radius: 2px;
          transition: background 0.2s, gap 0.25s;
          position: relative;
          overflow: hidden;
        }

        .cta-link::before {
          content: '';
          position: absolute;
          inset: 0;
          background: var(--gold);
          transform: translateX(-100%);
          transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 0;
        }

        .cta-link:hover::before {
          transform: translateX(0);
        }

        .cta-link span, .cta-arrow {
          position: relative;
          z-index: 1;
        }

        .cta-link:hover {
          gap: 20px;
        }

        .cta-arrow {
          display: inline-block;
          width: 16px;
          height: 1px;
          background: currentColor;
          position: relative;
          z-index: 1;
          flex-shrink: 0;
          transition: width 0.25s;
        }

        .cta-arrow::after {
          content: '';
          position: absolute;
          right: 0;
          top: -3px;
          width: 6px;
          height: 6px;
          border-right: 1px solid currentColor;
          border-top: 1px solid currentColor;
          transform: rotate(45deg);
        }

        /* Stats row */
        .stats {
          display: flex;
          align-items: center;
          gap: 48px;
          margin-top: 80px;
          padding-top: 40px;
          border-top: 0.5px solid var(--rule);
        }

        .stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .stat-num {
          font-family: 'Cormorant Garamond', serif;
          font-size: 32px;
          font-weight: 600;
          color: var(--ink);
          line-height: 1;
        }

        .stat-label {
          font-size: 11px;
          font-weight: 400;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--ink-soft);
        }

        .stat-divider {
          width: 0.5px;
          height: 40px;
          background: var(--rule);
          flex-shrink: 0;
        }

        /* Footer */
        .footer {
          padding: 24px;
          text-align: center;
          position: relative;
          z-index: 2;
          font-size: 12px;
          color: var(--ink-soft);
          letter-spacing: 0.05em;
          border-top: 0.5px solid var(--rule);
        }

        @media (max-width: 600px) {
          .corner { width: 70px; height: 70px; }
          .corner-tl { top: 16px; left: 16px; }
          .corner-br { bottom: 16px; right: 16px; }
          .stats { gap: 28px; }
          .stat-num { font-size: 26px; }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .eyebrow  { animation: fadeUp 0.6s ease both 0.1s; }
        .title    { animation: fadeUp 0.7s ease both 0.25s; }
        .subtitle-line { animation: fadeUp 0.6s ease both 0.4s; }
        .cta-link { animation: fadeUp 0.6s ease both 0.55s; }
        .stats    { animation: fadeUp 0.6s ease both 0.7s; }
      `}</style>

      <div className="page">
        <div className="bg-grid" />

        {/* Top-left corner ornament */}
        <svg className="corner corner-tl" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 4 L4 116" stroke="#B8965A" strokeWidth="0.5" opacity="0.4"/>
          <path d="M4 4 L116 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.4"/>
          <path d="M4 24 L24 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.25"/>
          <path d="M4 44 L44 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.15"/>
          <rect x="2" y="2" width="6" height="6" fill="#B8965A" opacity="0.6"/>
        </svg>

        {/* Bottom-right corner ornament */}
        <svg className="corner corner-br" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 4 L4 116" stroke="#B8965A" strokeWidth="0.5" opacity="0.4"/>
          <path d="M4 4 L116 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.4"/>
          <path d="M4 24 L24 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.25"/>
          <path d="M4 44 L44 4" stroke="#B8965A" strokeWidth="0.5" opacity="0.15"/>
          <rect x="2" y="2" width="6" height="6" fill="#B8965A" opacity="0.6"/>
        </svg>

        <main className="main">
          <p className="eyebrow">Property Administration</p>

          <h1 className="title">
            Master<br />
            <em>Location</em><br />
            Registry
          </h1>

          <div className="subtitle-line">
            <span className="subtitle">Manage developments, facilities &amp; amenities</span>
          </div>

          <Link href="/dashboard/home" className="cta-link">
            <span>Go to Dashboard</span>
            <span className="cta-arrow" />
          </Link>

          <div className="stats">
            <div className="stat">
              <span className="stat-num">UAE</span>
              <span className="stat-label">Region</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <span className="stat-num">AED</span>
              <span className="stat-label">Currency</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <span className="stat-num">Sqft</span>
              <span className="stat-label">Unit</span>
            </div>
          </div>
        </main>

        <footer className="footer">
          © 2026 Property Admin
        </footer>
      </div>
    </>
  )
}