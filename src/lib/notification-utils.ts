// Browser Notifications utility
// Uses the Notification API to show OS-level notifications
// Works on desktop (Windows/Mac/Linux) and Android (when PWA installed)

export type NotificationPermission = "default" | "granted" | "denied" | "unsupported";

export function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission as NotificationPermission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermission;
  } catch {
    return "denied";
  }
}

export function showBrowserNotification(
  title: string,
  options: {
    body?: string;
    icon?: string;
    badge?: string;
    tag?: string;
    requireInteraction?: boolean;
    onClick?: () => void;
  } = {}
): boolean {
  if (!isNotificationSupported()) return false;
  if (Notification.permission !== "granted") return false;

  try {
    const notification = new Notification(title, {
      body: options.body || "",
      icon: options.icon || "profile.png",
      badge: options.badge || "profile.png",
      tag: options.tag,
      requireInteraction: options.requireInteraction || false,
      dir: "rtl",
      lang: "ar",
    });

    if (options.onClick) {
      notification.onclick = () => {
        options.onClick?.();
        notification.close();
        // Focus the window
        window.focus();
      };
    }

    // Auto-close after 10 seconds (unless requireInteraction)
    if (!options.requireInteraction) {
      setTimeout(() => notification.close(), 10000);
    }

    return true;
  } catch (e) {
    console.error("Failed to show notification:", e);
    return false;
  }
}

// Check for due notifications from Firestore and show them as browser notifications
// Returns the IDs of notifications that were shown
export async function checkAndShowDueNotifications(
  notificationsApi: any,
  settings: Record<string, string>
): Promise<string[]> {
  // Check if browser notifications are enabled in settings
  if (settings.browser_notifications_enabled !== "true") return [];

  // Check permission
  if (getNotificationPermission() !== "granted") return [];

  const shownIds: string[] = [];
  try {
    const all = await notificationsApi.list();
    const now = new Date();

    // Find pending notifications that are due (scheduledFor <= now)
    // and haven't been shown yet (we track this via sessionStorage)
    const dueNotifications = all.filter((n: any) => {
      if (n.status !== "pending") return false;
      const scheduledFor = n.scheduledFor;
      if (!scheduledFor) return false;

      let scheduledDate: Date;
      try {
        if (typeof scheduledFor === "number") scheduledDate = new Date(scheduledFor);
        else if (scheduledFor && typeof scheduledFor === "object" && "toDate" in scheduledFor) {
          scheduledDate = (scheduledFor as any).toDate();
        } else {
          scheduledDate = new Date(scheduledFor);
        }
      } catch {
        return false;
      }

      // Due: scheduled time has passed
      return scheduledDate <= now;
    });

    // Show each due notification (only once per session)
    const sessionKey = "hayaati_shown_notifications";
    const shownInSession: string[] = JSON.parse(sessionStorage.getItem(sessionKey) || "[]");

    for (const n of dueNotifications) {
      if (shownInSession.includes(n.id)) continue;

      const shown = showBrowserNotification(n.title, {
        body: n.message,
        tag: n.id,
        requireInteraction: false,
        onClick: () => {
          // Mark as read when clicked
          notificationsApi.update(n.id, { status: "read" }).catch(() => {});
        },
      });

      if (shown) {
        shownIds.push(n.id);
        shownInSession.push(n.id);
        // Mark as sent in Firestore
        notificationsApi.update(n.id, { status: "sent", sentAt: new Date().toISOString() }).catch(() => {});
      }
    }

    // Keep only the last 100 shown IDs in session
    const trimmed = shownInSession.slice(-100);
    sessionStorage.setItem(sessionKey, JSON.stringify(trimmed));
  } catch (e) {
    console.error("Error checking due notifications:", e);
  }

  return shownIds;
}
