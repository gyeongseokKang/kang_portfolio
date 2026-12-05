import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { BottomDock } from "@/components/bottom-dock";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { ScrollToTop } from "@/components/scroll-to-top";
import { buttonVariants } from "@/components/ui/button";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { SidebarProvider } from "@/components/ui/sidebar";
import { routing } from "@/i18n/routing";
import { AppSidebar } from "@/shared/ui/app-sidebar";
import "../globals.css";

const pretendard = localFont({
  src: "../../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://portfolio.handykang.com";
  const t = await getTranslations("seo");

  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      // 정적 export는 / → /ko/ 리다이렉트라 /ko/ 가 정본
      canonical:
        locale === "ko" && !process.env.NEXT_PUBLIC_STATIC_EXPORT
          ? "/"
          : `/${locale}`,
    },
    title: t("title"),
    description: t("description"),
    openGraph: {
      title: t("title"),
      description: t("description"),
      images: [
        {
          url: "/images/intro/character_op.png",
          width: 1200,
          height: 630,
        },
      ],
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  // Ensure that the incoming `locale` is valid
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={`${pretendard.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="google-site-verification"
          content="3ciz45mUdwUVv18j3RKj0Zkl-Hu22fKCe82h8qzLVCA"
        />
        <meta
          name="naver-site-verification"
          content="caf276500aef5508a9380ca9dad2f487f9a13c54"
        />
        {/* 네이버 서치어드바이저: portfolio.handykang.com 소유 확인 */}
        <meta
          name="naver-site-verification"
          content="191475d8cfb5059c76fbb480771bae5199bd2e97"
        />
      </head>
      <body>
        <ThemeProvider
          storageKey="handy-portfolio-theme"
          attribute={"class"}
          defaultTheme="system"
          disableTransitionOnChange
        >
          <NextIntlClientProvider>
            <SidebarProvider open>
              <AppSidebar />
              <main className="relative min-w-0 w-full overflow-x-clip">
                <ScrollProgress />
                <div className="fixed top-2 right-2 z-50 flex gap-2 ">
                  <ThemeToggle
                    variant="circle"
                    start="top-right"
                    className={buttonVariants({
                      variant: "outline",
                      size: "icon-sm",
                    })}
                    iconClassName="size-4"
                  />
                  <LocaleSwitcher />
                </div>
                <div className="min-w-0 max-w-full overflow-x-clip">
                  {children}
                </div>
                <div className="fixed bottom-2 right-2 z-50 flex gap-2 items-end">
                  <BottomDock />
                  <ScrollToTop />
                </div>
              </main>
            </SidebarProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
      {process.env.NODE_ENV === "production" && (
        <GoogleAnalytics gaId="G-Z0NK0NNHPV" />
      )}
      <Analytics />
    </html>
  );
}
