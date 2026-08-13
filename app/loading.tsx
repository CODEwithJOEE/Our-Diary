export default function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-4">
      {/* Animated Heart Pulse / Spinner */}
      <div className="relative flex items-center justify-center">
        <div className="w-16 h-16 rounded-full border-4 border-rose-200 border-t-rose-500 animate-spin" />
        <span className="absolute text-xl animate-pulse">💕</span>
      </div>

      <div className="text-center space-y-1">
        <p className="text-sm font-serif font-bold text-neutral-700 animate-pulse">
          Loading...
        </p>
        <p className="text-xs text-neutral-400">Hold tight!</p>
      </div>
    </div>
  );
}
