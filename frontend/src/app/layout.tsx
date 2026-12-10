
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Notify Pro | Notification Management Platform",
  description:
    "Manage subscribers, devices and notification campaigns with Notify Pro.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
