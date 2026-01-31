import "./globals.css";
import { AuthProvider } from "./providers/AuthProvider";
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
          <Header />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
