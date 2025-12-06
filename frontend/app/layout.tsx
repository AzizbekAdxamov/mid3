import './globals.css';
import React from 'react';

export const metadata = {
  title: 'Data Insights App',
  description: 'Chat with data and visualize insights',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <div className="max-w-7xl mx-auto py-8 px-4">{children}</div>
      </body>
    </html>
  );
}
