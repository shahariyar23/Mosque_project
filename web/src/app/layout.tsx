import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/components/language-provider";
import { hindSiliguri, inter, montserrat, playfair, notoSerifBengali } from "./fonts";
import { AuthProvider } from "@/components/auth-provider";
import { MosqueBrandingProvider } from "@/components/mosque-branding-provider";
import { NoorLoader } from "@/components/loading/NoorLoader";
import { getApiBaseUrl } from "@/config/api";
import { ToastProvider } from "@/components/ui/toast";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://noormosque.org"),
  title: "Noor Community Mosque | Faith, Knowledge, Community",
  description: "A welcoming place for worship, learning and community.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const fontVariables = [inter, montserrat, playfair, hindSiliguri, notoSerifBengali]
    .map((font) => font.variable)
    .join(" ");

  return (
    <html lang="en">
      <head>
        {/* Opens the connection while the page is still loading, so the first API call need not wait for it. */}
        <link rel="preconnect" href={getApiBaseUrl()} crossOrigin="use-credentials" />
      </head>
      <body className={fontVariables}>
        {/*
          No session is seeded here. The signed-in state is whatever the API says it is — recovered from
          the refresh cookie on mount — because a session handed in from the server would make every
          visitor read as signed in, which is exactly what the guards exist to distinguish.
        */}
        <AuthProvider>
          <MosqueBrandingProvider>
            <NoorLoader />
            <LanguageProvider>
              <ToastProvider>{children}</ToastProvider>
            </LanguageProvider>
          </MosqueBrandingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
