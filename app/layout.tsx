import "./globals.css"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import Link from "next/link"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Smart Financial Tools - Mortgage Planner & Mutual Fund Analyzer",
  description: "Comprehensive financial planning tools for mortgages, SIP investments, and mutual fund analysis",
}

function Navigation() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">₹</span>
            </div>
            <span className="font-bold text-gray-800 text-lg">Smart Financial Tools</span>
          </Link>
          
          <div className="flex items-center space-x-6">
            <Link href="/mortgage-planner" className="text-gray-600 hover:text-blue-600 transition-colors text-sm md:text-base">
              <span className="hidden sm:inline">Mortgage Planner</span>
              <span className="sm:hidden">Mortgage</span>
            </Link>
            <Link href="/mf-analyzer" className="text-gray-600 hover:text-purple-600 transition-colors text-sm md:text-base">
              <span className="hidden sm:inline">MF Analyzer</span>
              <span className="sm:hidden">Analyzer</span>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Navigation />
        <div className="pt-20">{children}</div>
      </body>
    </html>
  )
}
