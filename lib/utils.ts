// Helper to parse YouTube URLs into embed URLs
export function getYouTubeEmbedUrl(url: string | null) {
  if (!url) return null;
  const regExp =
    /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);

  // A real video id is exactly 11 chars of [A-Za-z0-9_-]. Checking the
  // characters too stops values like "../abc" from altering the embed path.
  return match && /^[\w-]{11}$/.test(match[2])
    ? `https://www.youtube.com/embed/${match[2]}`
    : null;
}
