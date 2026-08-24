import "./globals.css";
import { CartProvider } from "@/contexts/CartContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/contexts/ToastContext";
import Basket from "@/components/Basket";
import ToastContainer from "@/components/common/ToastContainer";
import NotificationsFeedMount from "@/components/common/NotificationsFeedMount";

export const metadata = {
  title: {
    default: "Moon Coffee",
    template: "%s | Moon Coffee",
  },
  description:
    "Moon Coffee — drink the beautiful feeling of love. Browse our coffee, ice coffee, cake and food menu, or build your own custom layered drink.",
  applicationName: "Moon Coffee",
  openGraph: {
    title: "Moon Coffee",
    description:
      "Drink the beautiful feeling of love. Explore the menu or craft your own custom coffee at Moon Coffee.",
    siteName: "Moon Coffee",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>
            <CartProvider>
              {children}
              {/* Basket renders globally as an overlay above whatever route is active */}
              <Basket />
              {/* Toasts + the background notifications poller are global too */}
              <ToastContainer />
              <NotificationsFeedMount />
            </CartProvider>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
