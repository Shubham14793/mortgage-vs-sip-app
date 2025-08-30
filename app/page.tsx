import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AuthButton } from "@/components/AuthButton"

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 -mt-20 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-200/30 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute top-3/4 right-1/4 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 left-1/3 w-48 h-48 bg-indigo-200/30 rounded-full blur-3xl animate-pulse-slow"></div>
      </div>

      {/* Hero Section */}
      <section className="relative px-6 pt-32 pb-24 z-10">
        <div className="max-w-7xl mx-auto text-center">
          <div className="absolute right-0 top-0 p-4">
            <AuthButton />
          </div>
          <div className="mb-8">
            <div className="inline-block mb-4 px-4 py-2 bg-white/70 backdrop-blur-sm rounded-full text-sm font-medium text-blue-600 border border-blue-200">
              🚀 Free Financial Planning Tools
            </div>
            <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-6">
              Smart Financial Tools
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Your one-stop platform for intelligent financial planning and investment analysis
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <Link href="/mortgage-planner">
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-full text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300">
                Start Planning
              </Button>
            </Link>
            <Link href="/mf-analyzer">
              <Button variant="outline" className="border-2 border-purple-200 hover:border-purple-300 px-8 py-3 rounded-full text-lg font-semibold bg-white/50 backdrop-blur-sm hover:bg-white/70 transition-all duration-300">
                Analyze Investments
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">2+</div>
              <div className="text-gray-600">Financial Tools</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">₹10L+</div>
              <div className="text-gray-600">Calculations Processed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-indigo-600">100%</div>
              <div className="text-gray-600">Secure & Private</div>
            </div>
          </div>
        </div>
      </section>

      {/* Tools Section */}
      <section className="px-6 py-16">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Powerful Financial Tools
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Make informed financial decisions with our comprehensive suite of planning and analysis tools
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Mortgage vs SIP Planner */}
            <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-white/70 backdrop-blur-sm hover:bg-white/90">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-800">
                    🏠 Mortgage vs SIP Planner
                  </CardTitle>
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-xl">📊</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600 leading-relaxed">
                  Compare the financial impact of paying off your mortgage early versus investing in SIP. 
                  Get comprehensive analysis with tax calculations and interactive charts.
                </p>
                
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-sm font-semibold text-blue-600">LTCG Tax</div>
                    <div className="text-xs text-blue-500">Included</div>
                  </div>
                  <div className="text-center p-3 bg-indigo-50 rounded-lg">
                    <div className="text-sm font-semibold text-indigo-600">Scenarios</div>
                    <div className="text-xs text-indigo-500">Multiple</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">Mortgage Analysis</span>
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">SIP Projections</span>
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">Tax Calculations</span>
                </div>

                <Link href="/mortgage-planner" className="block">
                  <Button className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all duration-300">
                    Start Planning →
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Mutual Fund Analyzer */}
            <Card className="group hover:shadow-2xl transition-all duration-300 border-0 bg-white/70 backdrop-blur-sm hover:bg-white/90">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-2xl font-bold text-gray-800">
                    📈 Mutual Fund Analyzer
                  </CardTitle>
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <span className="text-white text-xl">🔍</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-600 leading-relaxed">
                  Deep dive into mutual fund performance with comprehensive NAV analysis. 
                  Upload CSV data, compare funds, and get detailed performance metrics.
                </p>
                
                <div className="grid grid-cols-2 gap-4 py-4">
                  <div className="text-center p-3 bg-purple-50 rounded-lg">
                    <div className="text-sm font-semibold text-purple-600">CAGR</div>
                    <div className="text-xs text-purple-500">Analysis</div>
                  </div>
                  <div className="text-center p-3 bg-pink-50 rounded-lg">
                    <div className="text-sm font-semibold text-pink-600">Risk</div>
                    <div className="text-xs text-pink-500">Metrics</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">NAV Upload</span>
                  <span className="px-3 py-1 bg-pink-100 text-pink-700 rounded-full text-sm">Performance</span>
                  <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">Comparison</span>
                </div>

                <Link href="/mf-analyzer" className="block">
                  <Button className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all duration-300">
                    Analyze Funds →
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-6 py-16 bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-800 mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Built with modern technology and financial expertise
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <span className="text-white text-2xl">🔒</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Secure & Private</h3>
              <p className="text-gray-600 text-sm">Your data stays local with client-side encryption</p>
            </div>

            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <span className="text-white text-2xl">⚡</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Fast & Accurate</h3>
              <p className="text-gray-600 text-sm">Real-time calculations with precise algorithms</p>
            </div>

            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <span className="text-white text-2xl">📱</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Mobile Friendly</h3>
              <p className="text-gray-600 text-sm">Responsive design works on all devices</p>
            </div>

            <div className="text-center group">
              <div className="w-16 h-16 bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                <span className="text-white text-2xl">🎯</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Expert Built</h3>
              <p className="text-gray-600 text-sm">Created by financial technology experts</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <Card className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 border-0 text-white">
            <CardContent className="py-12 px-8">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to Take Control of Your Finances?
              </h2>
              <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
                Start with our mortgage planner or dive deep into mutual fund analysis. 
                All tools are free and require no registration.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/mortgage-planner">
                  <Button className="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3 rounded-full text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300">
                    Plan Your Mortgage
                  </Button>
                </Link>
                <Link href="/mf-analyzer">
                  <Button variant="outline" className="border-2 border-white text-white hover:bg-white hover:text-blue-600 px-8 py-3 rounded-full text-lg font-semibold transition-all duration-300">
                    Analyze Mutual Funds
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-gray-400">
            © 2025 Smart Financial Tools. Built with Next.js and modern web technologies.
          </p>
        </div>
      </footer>
    </main>
  )
}
