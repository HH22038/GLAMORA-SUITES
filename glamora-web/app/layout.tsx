import "./globals.css";
import { AuthProvider } from "./providers/AuthProvider";
import { SubscriptionProvider } from "./providers/SubscriptionProvider";
import Header from "./components/Header";



export const metadata = {
  title: "Glamora Suites",
  description: "Sistema para salones de belleza | Glamora Suites",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <AuthProvider>
          <SubscriptionProvider>
            <Header />
            <main>{children}</main>
          </SubscriptionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

