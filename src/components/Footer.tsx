export function Footer() {
  return (
    <footer
      className="no-print mt-8 border-t py-4"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-muted)',
      }}
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono-num font-semibold" style={{ color: 'var(--text-secondary)' }}>
            ShopBench
          </span>
          <span aria-hidden="true">·</span>
          <span>Client-side CAD cut-list &amp; lumber optimizer. Auto-saved in local browser storage.</span>
        </div>
        <div className="flex items-center gap-3 font-mono-num text-[11px]">
          <a
            href="https://michaelrussell4.github.io/"
            className="underline decoration-dotted underline-offset-4 transition-colors hover:opacity-80"
            style={{ color: 'var(--cobalt-text)' }}
          >
            michaelrussell4.github.io
          </a>
        </div>
      </div>
    </footer>
  );
}
