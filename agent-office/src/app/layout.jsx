import "./globals.css";

export const metadata = {
  title: "Agent Office",
  description: "A fantasy developer office for Claude-style agents"
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
