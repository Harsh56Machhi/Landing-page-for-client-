import React, { useState, useEffect, Component, ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, ArrowRight, Sparkles, X, Mail, CheckCircle2, AlertCircle, Instagram, Play, User } from "lucide-react";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import samVideo from "./sam_ovens.mp4";

// Error Boundary Component
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    const { hasError, error } = this.state;
    if (hasError) {
      let message = "Something went wrong.";
      try {
        const parsed = JSON.parse(error.message);
        if (parsed.error) message = `Database Error: ${parsed.error}`;
      } catch (e) {
        message = error?.message || message;
      }

      return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black p-6 text-center">
          <div className="max-w-md space-y-4 rounded-3xl border border-red-500/20 bg-zinc-900 p-8 shadow-2xl">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h2 className="text-xl font-bold text-white">Application Error</h2>
            <p className="text-sm text-white/60">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-white/10 px-6 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [showForm, setShowForm] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [wantsToRide, setWantsToRide] = useState(true);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email && firstName && !isSubmitting) {
      setIsSubmitting(true);
      
      // --- GOOGLE SHEETS INTEGRATION ---
      const GOOGLE_SHEET_URL = ""; 
      
      try {
        // 1. Send to Stackby via our backend proxy
        const stackbyResponse = await fetch('/api/stackby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firstName, email, wantsToRide })
        });
        
        if (!stackbyResponse.ok) {
          console.warn("Stackby submission failed, check your environment variables.");
        }

        // 2. If you have a Google Script URL, send to Google Sheets
        if (GOOGLE_SHEET_URL) {
          await fetch(GOOGLE_SHEET_URL, {
            method: 'POST',
            mode: 'no-cors',
            cache: 'no-cache',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ firstName, email, wantsToRide })
          });
        }

        // 3. FIREBASE INTEGRATION (Optional: keep as backup)
        const path = 'landing_page_emails';
        await addDoc(collection(db, path), {
          firstName: firstName,
          email: email,
          wantsToRide: wantsToRide,
          createdAt: serverTimestamp()
        });
        
        setIsSubmitted(true);
        setTimeout(() => {
          setShowForm(false);
          setIsSubmitted(false);
          setFirstName("");
          setEmail("");
          setWantsToRide(true);
          setIsSubmitting(false);
        }, 2000);
      } catch (error) {
        setIsSubmitting(false);
        console.error("Submission error:", error);
        handleFirestoreError(error, OperationType.WRITE, 'landing_page_emails');
      }
    }
  };

  return (
    <div className="h-screen w-full overflow-y-auto overflow-x-hidden bg-black font-sans selection:bg-white/20 snap-y snap-mandatory scroll-smooth">
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl bg-black/60"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-zinc-900 p-8 shadow-2xl border border-white/10"
            >
              <button 
                onClick={() => setShowForm(false)}
                className="absolute right-6 top-6 text-white/40 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>

              {isSubmitted ? (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center py-12 text-center"
                >
                  <div className="mb-6 rounded-full bg-yellow-400/10 p-4">
                    <CheckCircle2 className="h-12 w-12 text-yellow-400" />
                  </div>
                  <h3 className="mb-2 text-2xl font-bold text-white">You're on the list!</h3>
                  <p className="text-white/60">We'll notify you the moment history unfolds.</p>
                </motion.div>
              ) : (
                <>
                  <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-400/10">
                      <Bell className="h-8 w-8 text-yellow-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white">Stay Notified</h3>
                    <p className="mt-2 text-white/50">Don't let the wave pass you by. Get notified first.</p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/30" />
                      <input
                        required
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Your First Name"
                        className="w-full rounded-2xl border border-white/10 bg-white/5 py-4 pl-12 pr-4 text-white outline-none transition-all focus:border-yellow-400/50 focus:bg-white/10"
                      />
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/30" />
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email address"
                        className="w-full rounded-2xl border border-white/10 bg-white/5 py-4 pl-12 pr-4 text-white outline-none transition-all focus:border-yellow-400/50 focus:bg-white/10"
                      />
                    </div>

                    <div className="flex items-center gap-3 px-2 py-2">
                      <div className="relative flex items-center cursor-pointer group" onClick={() => setWantsToRide(!wantsToRide)}>
                        <div className={`h-6 w-6 rounded-lg border-2 transition-all flex items-center justify-center ${wantsToRide ? 'bg-yellow-400 border-yellow-400' : 'border-white/20 hover:border-white/40 bg-white/5'}`}>
                          {wantsToRide && <CheckCircle2 className="h-4 w-4 text-black" />}
                        </div>
                        <span className="ml-3 text-sm text-white/70 select-none group-hover:text-white transition-colors">
                          I want to ride this wave
                        </span>
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full rounded-2xl bg-yellow-400 py-4 font-bold text-black transition-all hover:scale-[1.02] hover:bg-yellow-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? "SECURING..." : "SECURE MY SPOT"}
                    </button>
                    <p className="text-center text-[10px] uppercase tracking-widest text-white/30">
                      Join 2,400+ others riding the wave
                    </p>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}

        {showTerms && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl bg-black/60"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl overflow-hidden rounded-[2.5rem] bg-zinc-900 p-8 shadow-2xl border border-white/10"
            >
              <button 
                onClick={() => setShowTerms(false)}
                className="absolute right-6 top-6 text-white/40 hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>

              <div className="mb-2">
                <h3 className="text-2xl font-bold text-white mb-6">Terms and Conditions</h3>
                <div className="text-white/60 text-sm leading-relaxed space-y-4 max-h-[60vh] overflow-y-auto pr-4">
                  <p>
                    This message, including any hypothetical scenarios described, is provided for informational and illustrative purposes only and does not constitute professional advice. These scenarios are hypothetical and are not indicative of any specific outcome or past performance. Results will vary based on individual efforts and external factors. We make no promises or guarantees regarding your success or income level.
                  </p>
                  <p>
                    Please note that individual successes are influenced by personal abilities, market conditions, and other external factors. We assume no responsibility for decisions made or actions taken based on the content of this email. Always consult with qualified professionals before making significant business decisions.
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* PAGE 1 */}
      <section className="relative h-screen w-full snap-start overflow-hidden">
        {/* Background Image with Overlay */}
        <div 
          className="absolute inset-0 z-0 brightness-110"
          style={{
            backgroundImage: 'url("/background.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent" />
          
          {/* Animated Particles */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ 
                  opacity: Math.random() * 0.3 + 0.1,
                  x: Math.random() * 100 + "%",
                  y: Math.random() * 100 + "%",
                  scale: Math.random() * 0.5 + 0.5
                }}
                animate={{ 
                  y: [null, (Math.random() * 100 - 50) + "%"],
                  x: [null, (Math.random() * 100 - 50) + "%"],
                  opacity: [0.1, 0.3, 0.1],
                }}
                transition={{ 
                  duration: Math.random() * 10 + 10,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="absolute h-1 w-1 rounded-full bg-yellow-400/40 blur-[1px]"
              />
            ))}
          </div>

          {/* Soft Gradient Shift */}
          <motion.div 
            animate={{ 
              opacity: [0.2, 0.4, 0.2],
              scale: [1, 1.1, 1]
            }}
            transition={{ 
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="absolute inset-0 bg-gradient-to-tr from-yellow-400/5 via-transparent to-red-500/5 mix-blend-overlay"
          />
        </div>

        {/* Content */}
        <main className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          {/* Top Navigation / Social */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.5, duration: 0.8 }}
            className="absolute top-8 flex items-center gap-3"
          >
            <span className="text-[10px] font-bold tracking-[0.3em] text-white/40 uppercase">Follow Us On</span>
            <motion.a 
              href="https://www.instagram.com/harsh13machhi?igsh=MWJycDRnYmZpamlnMQ==" 
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.1, color: "#fde047" }}
              whileTap={{ scale: 0.9 }}
              className="text-white/60 transition-colors"
            >
              <Instagram className="h-5 w-5" />
            </motion.a>
          </motion.div>

          <div className="max-w-4xl">
            {/* Headline */}
            <h1 className="font-display text-2xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-8xl">
              <motion.span 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 0.9, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="block"
              >
                We’re Living Through An
              </motion.span>
              <motion.span 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="block text-yellow-400 text-glow"
              >
                Extraordinary Moment
              </motion.span>
              <motion.span 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 0.9, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="block text-yellow-400"
              >
                In History.
              </motion.span>
            </h1>

            <motion.p 
              initial={{ opacity: 0, filter: "blur(10px)" }}
              whileInView={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="mt-6 font-display text-base font-bold tracking-wide text-red-300 sm:mt-8 sm:text-2xl md:text-3xl"
            >
              Either You Ride This Wave, Or Let It Crush You.
            </motion.p>

            {/* Video Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="mt-10 relative max-w-2xl mx-auto group cursor-pointer overflow-hidden rounded-2xl border border-white/10 shadow-2xl bg-zinc-900/50 backdrop-blur-sm"
            >
              <video 
                controls
                className="w-full aspect-video object-cover opacity-90 group-hover:opacity-100 transition-opacity"
              >
                <source src={samVideo} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.7, duration: 0.4, type: "spring" }}
              className="mt-8 inline-block rounded-full bg-white/5 px-4 py-1.5 backdrop-blur-md border border-white/10 sm:mt-12 sm:px-6 sm:py-2"
            >
              <span className="text-[10px] font-medium tracking-widest text-white/90 uppercase sm:text-sm">
                The AI Content Creation Rush
              </span>
            </motion.div>

            {/* CTA Button */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.5, ease: "backOut" }}
              className="mt-12 sm:mt-16"
            >
              <motion.button 
                animate={{ 
                  scale: [1, 1.02, 1],
                  boxShadow: [
                    "0 0 0px rgba(250, 204, 21, 0)",
                    "0 0 20px rgba(250, 204, 21, 0.4)",
                    "0 0 0px rgba(250, 204, 21, 0)"
                  ]
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
                whileHover={{ scale: 1.08, backgroundColor: "#fde047" }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setShowForm(true)}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-yellow-400 px-6 py-3.5 text-[10px] font-bold tracking-widest text-black transition-all sm:gap-3 sm:px-12 sm:py-5 sm:text-base shadow-xl"
              >
                <Bell className="h-4 w-4 transition-transform group-hover:rotate-12 group-active:scale-125 sm:h-5 sm:w-5" />
                <span>CLICK HERE TO SET THE NOTIFICATION</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-active:translate-x-2 sm:h-5 sm:w-5" />
                
                {/* Click Flash Effect */}
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  whileTap={{ 
                    opacity: [0, 0.6, 0], 
                    scale: [0, 2],
                    transition: { duration: 0.4 } 
                  }}
                  className="absolute inset-0 bg-white rounded-full pointer-events-none"
                />

                {/* Subtle button glow */}
                <div className="absolute inset-0 -z-10 bg-yellow-400/40 blur-2xl transition-opacity group-hover:opacity-100 opacity-0" />
              </motion.button>
            </motion.div>

            {/* Trust Badges / Info */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 1.1, duration: 0.8 }}
              className="mt-6 flex items-center justify-center gap-4 text-[8px] font-medium tracking-widest text-zinc-500 uppercase sm:gap-8 sm:text-xs"
            >
              <span>No Need To Show Your Face</span>
              <div className="h-3 w-[1px] bg-zinc-800" />
              <span>No Experience Required</span>
            </motion.div>
          </div>

          {/* Scroll Indicator */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2, duration: 1, repeat: Infinity, repeatType: "reverse" }}
            className="absolute bottom-10 flex flex-col items-center gap-2 text-[10px] font-bold tracking-[0.4em] text-white/30 uppercase"
          >
            <span>Scroll Down</span>
            <div className="h-10 w-[1px] bg-gradient-to-b from-white/30 to-transparent" />
          </motion.div>
        </main>

        {/* Decorative Elements */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-[120px]" />
      </section>

      {/* PAGE 2 */}
      <section className="relative h-screen w-full snap-start overflow-hidden">
        {/* Background Image with Overlay */}
        <div 
          className="absolute inset-0 z-0 brightness-110"
          style={{
            backgroundImage: 'url("/background2.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black" />
        </div>

        {/* Content */}
        <main className="relative z-10 flex h-full flex-col items-center justify-start px-6 py-20 text-center overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="max-w-3xl space-y-4 sm:space-y-6 text-white my-auto"
          >
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="space-y-4"
            >
              <h2 className="font-display text-xl font-bold tracking-tight sm:text-3xl md:text-4xl text-[#E3C9A6]">
                No One Knows What's After This…
              </h2>
              <div className="space-y-1 font-display font-bold tracking-tighter text-lg sm:text-2xl opacity-90">
                <p>Few will live in grief and sorrow,</p>
                <p>While others will watch their <span className="text-[#E3C9A6]">mothers’ eyes fill with pride.</span></p>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-1 font-display font-bold tracking-tighter text-lg sm:text-2xl md:text-3xl"
            >
              <p>A new house,</p>
              <p>A bigger smile,</p>
              <p>And a father saying,</p>
              <p>“That’s my child.”</p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-3 font-display font-bold tracking-tighter text-lg sm:text-2xl opacity-80"
            >
              <p className="italic">It's all about <span className="text-[#E3C9A6] underline decoration-[#E3C9A6]">the art of timing.</span></p>
              <p>And honestly,</p>
              <p>I don’t know when the next 5th life-changing opportunity will come.</p>
              <p className="opacity-100">
                Because the impact of Superhuman AI in the next decade will be enormous,
              </p>
              <p className="opacity-100">
                Greater than the Industrial Revolution itself.
              </p>
              <p>It took humanity a hundred years to move past that era.</p>
              <p className="opacity-100"><span className="text-[#E3C9A6]">But this one...</span></p>
              <p className="opacity-100">This will last a century and beyond.</p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="space-y-3 font-display font-bold tracking-tighter text-lg sm:text-2xl opacity-70"
            >
              <p>By then,</p>
              <p>Neither you nor I will be here</p>
              <p>I don't know who will tell the next generation about such kinds of opportunities.</p>
              <p>Maybe no one.</p>
              <p className="opacity-100">
                But if you set the foundation now,
              </p>
              <p className="opacity-100">
                If you build generational wealth,
              </p>
              <p className="opacity-100">
                It can echo through eternity.
              </p>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9 }}
              className="pt-2 space-y-1"
            >
              <p className="font-display text-lg font-bold tracking-tighter sm:text-2xl">One choice,</p>
              <p className="font-display text-lg font-bold tracking-tighter sm:text-2xl">One moment,</p>
              <p className="font-display text-lg font-bold tracking-tighter sm:text-2xl">That's all it takes to change everything.</p>
            </motion.div>

            {/* Page 2 CTA */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.1, duration: 0.8 }}
              className="pt-4"
            >
              <motion.button 
                animate={{ 
                  scale: [1, 1.02, 1],
                  boxShadow: [
                    "0 0 0px rgba(250, 204, 21, 0)",
                    "0 0 20px rgba(250, 204, 21, 0.4)",
                    "0 0 0px rgba(250, 204, 21, 0)"
                  ]
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
                whileHover={{ scale: 1.08, backgroundColor: "#fde047" }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setShowForm(true)}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-yellow-400 px-6 py-3.5 text-[10px] tracking-widest text-black transition-all sm:gap-3 sm:px-12 sm:py-5 sm:text-base shadow-xl"
              >
                <Bell className="h-4 w-4 transition-transform group-hover:rotate-12 group-active:scale-125 sm:h-5 sm:w-5" />
                <span>CLICK HERE TO SET THE NOTIFICATION…</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-active:translate-x-2 sm:h-5 sm:w-5" />

                {/* Click Flash Effect */}
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  whileTap={{ 
                    opacity: [0, 0.6, 0], 
                    scale: [0, 2],
                    transition: { duration: 0.4 } 
                  }}
                  className="absolute inset-0 bg-white rounded-full pointer-events-none"
                />

                <div className="absolute inset-0 -z-10 bg-yellow-400/40 blur-2xl transition-opacity group-hover:opacity-100 opacity-0" />
              </motion.button>
            </motion.div>

            {/* Terms and Conditions Link */}
            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: 1.3 }}
              className="pt-12 pb-8"
            >
              <button 
                onClick={() => setShowTerms(true)}
                className="text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors uppercase tracking-[0.2em]"
              >
                Terms and Conditions
              </button>
            </motion.div>
          </motion.div>
        </main>

        {/* Decorative Elements */}
        <div className="pointer-events-none absolute right-0 top-0 -z-10 h-[400px] w-[400px] rounded-full bg-yellow-400/5 blur-[100px]" />
        <div className="pointer-events-none absolute left-0 bottom-0 -z-10 h-[400px] w-[400px] rounded-full bg-red-500/5 blur-[100px]" />
      </section>
    </div>
  );
}
