"use client";

import { useNotificationsFeed } from "@/hooks/useNotificationsFeed";
import OrderReadyAlert from "@/components/common/OrderReadyAlert";

export default function NotificationsFeedMount() {
  const { orderReadyAlert, dismissOrderReadyAlert } = useNotificationsFeed();
  return <OrderReadyAlert notification={orderReadyAlert} onDismiss={dismissOrderReadyAlert} />;
}
