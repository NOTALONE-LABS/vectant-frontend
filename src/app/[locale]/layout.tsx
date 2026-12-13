import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Providers } from "../providers";
import { isLocale, languageTag, locales } from "@/lib/i18n/config";
import { loadMessages } from "@/lib/i18n/messages";
import { themeScript } from "@/lib/theme";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: "Vectant", template: "%s · Vectant" },
  description: "Business banking across cash and crypto.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#034297",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = await loadMessages(locale);

  return (
    <html lang={languageTag[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers locale={locale} messages={messages}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
