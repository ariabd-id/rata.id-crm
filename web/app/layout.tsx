import './globals.css';

export const metadata = {
  title: 'Case 3 — Chat UI',
  description:
    'UI sederhana: list chat kiri, chat kanan. GraphQL + realtime websocket.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
