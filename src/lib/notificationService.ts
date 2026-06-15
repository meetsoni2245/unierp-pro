/**
 * Safe Browser Web Notification Service
 * UniERP Authoritative Real-Time System Push Agent
 */

let seenNotificationIds = new Set<number>();

/**
 * Initialize Web Notification permissions and cache
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    console.warn("[NotificationService] Push notifications are not supported in this browser environment.");
    return "denied";
  }

  try {
    const currentPermission = Notification.permission;
    if (currentPermission === "default") {
      const permission = await Notification.requestPermission();
      console.log(`[NotificationService] Permission response: ${permission}`);
      return permission;
    }
    return currentPermission;
  } catch (err) {
    console.error("[NotificationService] Failed requesting permissions:", err);
    return "denied";
  }
}

interface NotificationOptions {
  body: string;
  tag?: string;
  icon?: string;
  data?: any;
}

/**
 * Instantly fire a beautiful browser push notification
 */
export function fireBrowserNotification(title: string, options: NotificationOptions, onClick?: () => void): Notification | null {
  if (typeof window === "undefined" || !("Notification" in window)) return null;
  if (Notification.permission !== "granted") return null;

  try {
    const defaultIcon = "/favicon.ico"; // Graceful fallback icon
    const targetOptions: NotificationOptions & { icon: string; requireInteraction: boolean } = {
      body: options.body,
      tag: options.tag || "unierp-notice-group",
      icon: options.icon || defaultIcon,
      data: options.data,
      requireInteraction: false,
    };

    const notification = new Notification(title, targetOptions);

    notification.onclick = (e) => {
      e.preventDefault();
      window.focus();
      if (onClick) {
        onClick();
      }
      notification.close();
    };

    return notification;
  } catch (err) {
    console.error("[NotificationService] Dispatch failed:", err);
    return null;
  }
}

/**
 * Synchronize database notification lists with browser native push notifications
 * Tracks seen alerts to avoid duplicate spamming across polling periods.
 */
export function synchronizeNotifications(
  notifs: { id: number; title: string; message: string; type: string; isRead: boolean }[],
  onNewNotificationClick?: (notif: any) => void
): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  // If this is the very first sync, populate seen set to avoid back-alerting older database messages
  const isFirstSync = seenNotificationIds.size === 0;

  notifs.forEach((notif) => {
    // Only process unread and never before seen items
    if (!notif.isRead && !seenNotificationIds.has(notif.id)) {
      seenNotificationIds.add(notif.id);

      if (!isFirstSync) {
        // Dispatch elegant real-time desktop notification
        console.log(`[NotificationService] Sync: Triggering push alert for new message: "${notif.title}"`);
        
        // Define high contrast icon depending on type
        let iconSymbol = "📢";
        if (notif.type === "SECURITY") iconSymbol = "🛡️";
        else if (notif.type === "FINANCE") iconSymbol = "💳";
        else if (notif.type === "ATTENDANCE") iconSymbol = "⚠️";
        else if (notif.type === "GRADE") iconSymbol = "🎓";
        else if (notif.type === "ACADEMIC") iconSymbol = "📚";

        fireBrowserNotification(
          `${iconSymbol} ${notif.title}`,
          {
            body: notif.message,
            tag: `notif-tag-${notif.id}`, // Individual tags support grouping to prevent overlap
          },
          () => {
            if (onNewNotificationClick) {
              onNewNotificationClick(notif);
            }
          }
        );
      }
    } else if (notif.isRead) {
      // Keep state clean and remove read objects from check list
      seenNotificationIds.add(notif.id);
    }
  });
}

/**
 * Clear notification tracking cache (e.g., on logout)
 */
export function resetNotificationSyncCache(): void {
  seenNotificationIds.clear();
}
