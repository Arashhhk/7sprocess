"use client";

import { useCallback, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useInterval } from "@/hooks/useInterval";
import { api } from "@/lib/apiClient";

const POLL_MS = 15_000;

const TONE_BY_TITLE = {
  "Club request accepted": "success",
  "Club request rejected": "default",
  "New message": "default",
  "Club is now full": "warning",
  "Removed from Club": "warning",
  "Club closed": "default",
  "You've been invited": "success",
  "New Club join request": "default",
};

/**
 * Mounted once near the app root. Only polls while a user is logged in.
 * Surfaces unread notifications as toasts (join accepted/rejected, new
 * message, club full/closed, invites) and marks each as read once shown so
 * it doesn't repeat on the next poll.
 *
 * "order_ready" notifications are handled specially (not as a routine
 * toast, which a distracted customer could miss while their drink sits
 * getting cold):
 *  - Tier 1: if the browser has granted Notification permission, fire a
 *    real OS-level notification (works even if the tab is backgrounded)
 *    plus a vibration where supported.
 *  - Tier 2: if permission was denied/never granted, fall back to a
 *    BLOCKING modal (see components/common/OrderReadyAlert.js) shown the
 *    next time the customer is active in the app.
 */
export function useNotificationsFeed() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const shownIds = useRef(new Set());
  const isFirstPoll = useRef(true);
  const [orderReadyAlert, setOrderReadyAlert] = useState(null);

  const notifyOrderReady = useCallback((notification) => {
    if (typeof window === "undefined" || typeof Notification === "undefined") {
      setOrderReadyAlert(notification);
      return;
    }

    const fireNative = () => {
      try {
        new Notification(notification.title, { body: notification.message, icon: "/favicon.ico" });
      } catch {
        // Some browsers restrict this to service-worker contexts -- fall
        // through to the in-app modal instead of failing silently.
        setOrderReadyAlert(notification);
      }
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
    };

    if (Notification.permission === "granted") {
      fireNative();
    } else if (Notification.permission === "denied") {
      setOrderReadyAlert(notification);
    } else {
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") fireNative();
        else setOrderReadyAlert(notification);
      });
    }
  }, []);

  const dismissOrderReadyAlert = useCallback(() => setOrderReadyAlert(null), []);

  const poll = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get("/api/notifications?unreadOnly=true&limit=10");
      const items = res.data;

      // On the very first poll after login/mount, just mark everything as
      // seen without spamming toasts for a backlog of old notifications.
      if (isFirstPoll.current) {
        items.forEach((n) => shownIds.current.add(n._id));
        isFirstPoll.current = false;
        return;
      }

      for (const notification of items) {
        if (shownIds.current.has(notification._id)) continue;
        shownIds.current.add(notification._id);

        if (notification.type === "order_ready") {
          notifyOrderReady(notification);
        } else {
          showToast({
            title: notification.title,
            description: notification.message,
            tone: TONE_BY_TITLE[notification.title] || "default",
          });
        }

        api.patch(`/api/notifications/${notification._id}`).catch(() => {});
      }
    } catch {
      // Silent — notifications are a nice-to-have, not critical path.
    }
  }, [isAuthenticated, showToast, notifyOrderReady]);

  useInterval(poll, isAuthenticated ? POLL_MS : null);

  return { orderReadyAlert, dismissOrderReadyAlert };
}
