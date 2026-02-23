import "./globals.css";
import { AuthProvider } from "@/app/providers/AuthProvider";
import { SubscriptionProvider } from "@/app/providers/SubscriptionProvider";

export const metadata = {
  title: "Glamora Suites",
  description: "Sistema para salones de belleza | Glamora Suites",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <AuthProvider>
          <SubscriptionProvider>
            {children}
          </SubscriptionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
