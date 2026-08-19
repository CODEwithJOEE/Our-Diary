// app/lib/notifications.ts
export async function subscribeToPushNotifications() {
  const response = await fetch("/api/lib/notifications/subscribe", {
    method: "POST",
  });
  if (!response.ok) throw new Error("Failed to subscribe");
  return await response.json();
}
