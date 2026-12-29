import type { Metadata } from "next";
import { StoreProvider } from "@/components/Store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shahi Handi — Menu Book Ordering",
  description:
    "Order from the menu book: set your table, seal the box, and watch it come to you.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-GB">
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
