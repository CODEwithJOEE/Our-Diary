// Lightweight loader: pure CSS, no JS, no images. Only `transform`/`opacity`
// are animated (cheap, GPU-composited) and everything stops for users who
// prefer reduced motion. Colors come from the CSS variables set by the layout.
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen flex flex-col items-center justify-center gap-4 p-6"
      style={{
        backgroundColor: "var(--theme-bg, #FAF7F2)",
        color: "var(--theme-text, #2D3436)",
      }}
    >
      <div className="relative flex items-center justify-center w-16 h-16">
        <div
          className="absolute inset-0 rounded-full border-4 animate-spin motion-reduce:animate-none"
          style={{
            borderColor:
              "color-mix(in srgb, var(--theme-primary, #E17055) 22%, transparent)",
            borderTopColor: "var(--theme-primary, #E17055)",
          }}
        />
        <span className="text-xl heartbeat" aria-hidden="true">
          💕
        </span>
      </div>
      <p className="text-sm font-serif font-bold opacity-70">Loading…</p>
      <span className="sr-only">Loading, please wait</span>
    </div>
  );
}
