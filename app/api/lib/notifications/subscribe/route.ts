import { NextResponse } from "next/server";
import webpush from "web-push"; // ✅ Fixed import

webpush.setVapidDetails(
  "mailto:your-email@example.com", // Change to your email
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
);

export async function POST(request: Request) {
  const { subscription, title, body, url } = await request.json();

  try {
    await webpush.sendNotification(
      subscription,
      JSON.stringify({ title, body, url }),
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Push error:", error);
    return NextResponse.json({ error: "Failed to send" }, { status: 500 });
  }
}
