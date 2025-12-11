"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import LoginModal from "@/components/login-modal"
import SignupModal from "@/components/signup-modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  MapPin,
  Droplets,
  Thermometer,
  Cloud,
  Leaf,
  TrendingUp,
  ArrowRight,
  Check,
  Zap,
  Shield,
  BarChart3,
} from "lucide-react"

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isSignupOpen, setIsSignupOpen] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    let animationId: number
    let time = 0

    const animate = () => {
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
      gradient.addColorStop(0, "rgba(76, 175, 80, 0.05)")
      gradient.addColorStop(1, "rgba(76, 175, 80, 0)")

      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      ctx.strokeStyle = "rgba(76, 175, 80, 0.15)"
      ctx.lineWidth = 1.5

      for (let i = 0; i < 5; i++) {
        ctx.beginPath()
        const y = (canvas.height / 5) * i
        ctx.moveTo(0, y + Math.sin(time * 0.0005 + i) * 30)

        for (let x = 0; x < canvas.width; x += 40) {
          ctx.lineTo(x, y + Math.sin((time * 0.0005 + i + x * 0.01) * Math.PI) * 30)
        }
        ctx.stroke()
      }

      time++
      animationId = requestAnimationFrame(animate)
    }

    animate()
    return () => cancelAnimationFrame(animationId)
  }, [])

  // Intercept clicks on links that navigate to "/signup" and open the signup modal instead
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (e.defaultPrevented) return
      // only handle left-click without modifier keys
      // @ts-ignore
      if ((e as any).button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const target = e.target as Element | null
      if (!target || !target.closest) return
      const anchor = target.closest('a') as HTMLAnchorElement | null
      if (!anchor) return

      const href = anchor.getAttribute('href') || ''
      if (!href) return

      try {
        const url = new URL(href, window.location.href)
        if (url.pathname === '/signup') {
          e.preventDefault()
          setIsSignupOpen(true)
        }
      } catch {
        // ignore malformed URLs
      }
    }

    document.addEventListener('click', onDocClick)
    return () => document.removeEventListener('click', onDocClick)
  }, [])

  const features = [
    {
      icon: <Droplets className="w-6 h-6" />,
      title: "Soil Moisture",
      description: "Real-time soil moisture levels to optimize irrigation and prevent crop damage",
    },
    {
      icon: <Thermometer className="w-6 h-6" />,
      title: "Temperature Tracking",
      description: "Monitor field temperatures 24/7 with precision sensors for climate control",
    },
    {
      icon: <Cloud className="w-6 h-6" />,
      title: "Humidity Analysis",
      description: "Track atmospheric humidity to predict disease and manage crop health",
    },
    {
      icon: <MapPin className="w-6 h-6" />,
      title: "GPS Mapping",
      description: "Locate all IoT devices on interactive maps for better field management",
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Data Analytics",
      description: "Comprehensive insights and trends to make informed agricultural decisions",
    },
    {
      icon: <Leaf className="w-6 h-6" />,
      title: "Growth Optimization",
      description: "AI-powered recommendations for maximizing crop yields and sustainability",
    },
  ]

  return (
    <div className="w-full bg-background overflow-hidden">
      <LoginModal
        open={isLoginOpen}
        onOpenChange={setIsLoginOpen}
        onRequestOpenSignup={() => {
          setIsLoginOpen(false)
          setIsSignupOpen(true)
        }}
      />
      <SignupModal
        open={isSignupOpen}
        onOpenChange={setIsSignupOpen}
        onRequestOpenLogin={() => {
          setIsSignupOpen(false)
          setIsLoginOpen(true)
        }}
      />
      {/* Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="AgriSense" className="w-8 h-8 rounded-lg" />
            <span className="font-bold text-xl text-primary">AgriSense</span>
          </div>
            <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-primary transition">
              Features
            </a>
            <a href="#about" className="text-sm font-medium text-muted-foreground hover:text-primary transition">
              About
            </a>
            <Button onClick={() => setIsLoginOpen(true)} className="bg-primary hover:bg-primary/90 text-white rounded-full">
              Get Started
            </Button>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <section
        className="relative min-h-screen pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden flex items-center bg-linear-to-br from-[#005c2b] to-[#23b14d]"
      >
        <div className="relative max-w-7xl mx-auto w-full grid md:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <div className="space-y-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 bg-white/20 px-4 py-2.5 rounded-full border border-white/30 backdrop-blur-sm"
              >
                <span className="flex h-2 w-2 rounded-full bg-white" />
                <span className="text-sm font-semibold text-white">Now Available</span>
              </motion.div>
              <h1 className="text-6xl md:text-7xl font-bold text-white leading-tight">
                Smart Agriculture for the Modern Farm
              </h1>
              <p className="text-lg text-white/90 max-w-lg leading-relaxed">
                AgriSense uses advanced IoT sensors and real-time analytics to optimize crop growth, reduce water
                consumption, and maximize yields across rice fields.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                size="lg"
                onClick={() => setIsLoginOpen(true)}
                className="bg-white hover:bg-white/90 text-primary rounded-full text-base h-12 px-8 group shadow-lg font-semibold"
              >
                Start Monitoring
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-full text-base h-12 px-8 border-2 border-white text-white hover:bg-white/10 bg-transparent font-semibold"
              >
                Watch Demo
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="relative"
          >
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-2xl">
              <img
                src="/green-rice-field-with-iot-sensors-and-technology-o.jpg"
                alt="Smart rice field monitoring with AgriSense IoT sensors"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-primary/20 to-transparent" />

              <div className="absolute inset-0 p-8 flex items-end justify-between">
                {[
                  { label: "Soil Moisture", value: "68%" },
                  { label: "Temperature", value: "28°C" },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + i * 0.1 }}
                    className="backdrop-blur-md bg-white/20 border border-white/30 rounded-2xl p-4 text-white text-center"
                  >
                    <div className="text-2xl font-bold">{item.value}</div>
                    <div className="text-xs opacity-90 mt-1">{item.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>

            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Number.POSITIVE_INFINITY }}
              className="absolute -top-6 -right-6 w-24 h-24 bg-white rounded-full shadow-2xl flex items-center justify-center"
            >
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">24</div>
                <div className="text-xs text-primary/80 font-semibold">Devices</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 bg-background relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: "-100px" }}
            className="text-center mb-20 space-y-4"
          >
            <span className="inline-block px-4 py-2 bg-primary/10 rounded-full text-sm font-semibold text-primary border border-primary/30">
              Features
            </span>
            <h2 className="text-5xl md:text-6xl font-bold text-foreground">Comprehensive Monitoring</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Track every aspect of your rice fields with precision sensors and intelligent analytics
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ staggerChildren: 0.12, delayChildren: 0.2 }}
            viewport={{ once: true, margin: "-100px" }}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {features.map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                viewport={{ once: true }}
              >
                <Card className="h-full border-2 border-border hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/20 group overflow-hidden bg-white">
                  <CardHeader>
                    <div className="w-14 h-14 bg-primary/10 group-hover:bg-primary/20 rounded-xl flex items-center justify-center text-primary transition-all duration-300 mb-4 group-hover:scale-110">
                      {feature.icon}
                    </div>
                    <CardTitle className="text-foreground text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Map/Hardware Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-background relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true, margin: "-100px" }}
            >
              <div className="relative w-full aspect-square rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src="/gps-mapping-interface-for-agricultural-fields-with.jpg"
                  alt="Interactive map showing IoT device locations in rice fields"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-t from-primary/30 via-transparent to-transparent" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true, margin: "-100px" }}
              className="space-y-8"
            >
              <div className="space-y-4">
                <h2 className="text-5xl md:text-6xl font-bold text-foreground leading-tight">
                  Locate Your Devices Instantly
                </h2>
                <p className="text-xl text-muted-foreground leading-relaxed">
                  Our interactive mapping system shows you exactly where each IoT sensor is deployed across your rice
                  fields. Monitor device status, battery levels, and signal strength in real-time.
                </p>
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ staggerChildren: 0.12, delayChildren: 0.2 }}
                viewport={{ once: true, margin: "-50px" }}
                className="space-y-4"
              >
                {["Real-time GPS tracking", "Device health monitoring", "Quick device management"].map((benefit, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    viewport={{ once: true }}
                    className="flex items-center gap-4"
                  >
                    <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center shrink-0 text-primary">
                      <Check className="w-5 h-5" />
                    </div>
                    <span className="text-foreground font-medium text-lg">{benefit}</span>
                  </motion.div>
                ))}
              </motion.div>

              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-white rounded-full text-base h-12 px-8 shadow-lg shadow-primary/30 transition-all mt-4"
              >
                Explore Mapping
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About Section - Benefits Grid */}
      <section id="about" className="py-24 px-4 sm:px-6 lg:px-8 bg-background relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: "-100px" }}
            className="text-center space-y-4 mb-20"
          >
            <span className="inline-block px-4 py-2 bg-primary/10 rounded-full text-sm font-semibold text-primary border border-primary/30">
              Why Choose Us
            </span>
            <h2 className="text-5xl md:text-6xl font-bold text-foreground">Transforming Agriculture</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Built by agricultural experts and technology innovators to bring precision farming to every rice field
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ staggerChildren: 0.12, delayChildren: 0.2 }}
            viewport={{ once: true, margin: "-100px" }}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {[
              { icon: <Zap className="w-6 h-6" />, text: "Reduce water usage by up to 40%" },
              { icon: <Shield className="w-6 h-6" />, text: "Prevent crop loss through early warning" },
              { icon: <BarChart3 className="w-6 h-6" />, text: "Increase yield efficiency" },
              { icon: <Leaf className="w-6 h-6" />, text: "Sustainable farming practices" },
              { icon: <Cloud className="w-6 h-6" />, text: "Real-time mobile alerts" },
              { icon: <Check className="w-6 h-6" />, text: "Easy integration with existing systems" },
            ].map((benefit, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                viewport={{ once: true }}
              >
                <div className="bg-white rounded-2xl p-8 border-2 border-primary/20 hover:border-primary/50 text-center space-y-4 hover:shadow-lg hover:shadow-primary/15 transition-all duration-300 group cursor-pointer h-full">
                  <div className="w-14 h-14 bg-primary/10 group-hover:bg-primary/20 rounded-xl flex items-center justify-center mx-auto text-primary transition-all group-hover:scale-110">
                    {benefit.icon}
                  </div>
                  <p className="text-foreground font-semibold text-lg leading-relaxed">{benefit.text}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-primary relative overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto text-center space-y-8 relative z-10"
        >
          <div className="space-y-4">
            <h2 className="text-5xl md:text-6xl font-bold text-white">Ready to Transform Your Farm?</h2>
            <p className="text-xl text-white/90 leading-relaxed">
              Join hundreds of farms already using AgriSense to increase productivity and sustainability
            </p>
          </div>
          <Button
            size="lg"
            className="bg-white hover:bg-white/90 text-primary rounded-full text-base h-12 px-8 shadow-lg font-semibold group"
          >
            Get Started Today
            <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition" />
          </Button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-primary" />
                </div>
                <span className="font-bold text-xl text-white">AgriSense</span>
              </div>
              <p className="text-background/70 leading-relaxed">
                Transforming agriculture with smart IoT monitoring and real-time analytics.
              </p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-background/70">
                <li>
                  <a href="#" className="hover:text-white transition">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    Pricing
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    API
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-background/70">
                <li>
                  <a href="#" className="hover:text-white transition">
                    About
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    Blog
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    Careers
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-background/70">
                <li>
                  <a href="#" className="hover:text-white transition">
                    Privacy
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    Terms
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:text-white transition">
                    Contact
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-background/20 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-background/60 text-sm">© 2025 AgriSense. All rights reserved.</p>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="#" className="text-background/60 hover:text-white transition text-sm">
                Twitter
              </a>
              <a href="#" className="text-background/60 hover:text-white transition text-sm">
                LinkedIn
              </a>
              <a href="#" className="text-background/60 hover:text-white transition text-sm">
                GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
