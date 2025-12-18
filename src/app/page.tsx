'use client';

import { useState } from 'react';
import { WalletConnect } from '@/components/WalletConnect';
import { PaymentWidget } from '@/components/PaymentWidget';
import { TransactionHistory } from '@/components/TransactionHistory';
import { FeatureShowcase } from '@/components/FeatureShowcase';
import { useLazorkit } from '@/providers/LazorkitProvider';
import { 
  Fingerprint, 
  Zap, 
  Shield, 
  ArrowRight,
  Github,
  BookOpen,
  Sparkles
} from 'lucide-react';

/**
 * ============================================
 * MAIN PAGE COMPONENT
 * ============================================
 * 
 * This is the main landing page that demonstrates:
 * 1. Passkey-based wallet connection
 * 2. Gasless payment widget
 * 3. Transaction history
 * 4. Feature showcase
 * 
 * The page is designed to be a practical example that other
 * developers can learn from and adapt for their own projects.
 */
export default function Home() {
  const { isConnected } = useLazorkit();
  const [activeTab, setActiveTab] = useState<'pay' | 'history'>('pay');

  return (
    <main className="min-h-screen bg-night-950 relative overflow-hidden">
      {/* ============================================
          BACKGROUND EFFECTS
          Creates depth with gradient mesh and noise
          ============================================ */}
      <div className="fixed inset-0 bg-mesh pointer-events-none" />
      <div className="fixed inset-0 noise pointer-events-none" />
      
      {/* Animated gradient orbs */}
      <div className="fixed top-20 left-10 w-96 h-96 bg-lazor-500/20 rounded-full blur-3xl animate-float" />
      <div className="fixed bottom-20 right-10 w-80 h-80 bg-sol-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />

      {/* ============================================
          HEADER / NAVIGATION
          ============================================ */}
      <header className="relative z-10 border-b border-night-800/50 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lazor-500 to-sol-500 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white">Solana Pay</h1>
              <p className="text-xs text-night-400">Powered by Lazorkit</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            <a 
              href="https://docs.lazorkit.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn-ghost flex items-center gap-2 text-sm"
            >
              <BookOpen className="w-4 h-4" />
              Docs
            </a>
            <a 
              href="https://github.com/lazor-kit/lazor-kit" 
              target="_blank" 
              rel="noopener noreferrer"
              className="btn-ghost flex items-center gap-2 text-sm"
            >
              <Github className="w-4 h-4" />
              GitHub
            </a>
          </nav>

          {/* Wallet Connect (always visible in header) */}
          <WalletConnect variant="compact" />
        </div>
      </header>

      {/* ============================================
          HERO SECTION
          Introduces the demo and its capabilities
          ============================================ */}
      {!isConnected && (
        <section className="relative z-10 py-20 px-6">
          <div className="max-w-4xl mx-auto text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-lazor-500/10 border border-lazor-500/20 text-lazor-400 text-sm mb-8 animate-fade-in">
              <Sparkles className="w-4 h-4" />
              <span>Lazorkit SDK Integration Example</span>
            </div>

            {/* Main headline */}
            <h1 className="font-display text-5xl md:text-7xl font-bold text-white mb-6 animate-slide-up">
              Pay with{' '}
              <span className="gradient-text">Passkey</span>
            </h1>

            {/* Subheadline */}
            <p className="text-xl text-night-300 max-w-2xl mx-auto mb-12 animate-slide-up stagger-1 text-balance">
              Experience the future of Web3 payments. No wallet app, no seed phrases. 
              Just your fingerprint or face — secured by Solana.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-4 mb-12 animate-slide-up stagger-2">
              <FeaturePill icon={Fingerprint} label="Passkey Auth" />
              <FeaturePill icon={Zap} label="Gasless Txns" />
              <FeaturePill icon={Shield} label="Smart Wallet" />
            </div>

            {/* CTA */}
            <div className="animate-slide-up stagger-3">
              <WalletConnect variant="hero" />
            </div>
          </div>
        </section>
      )}

      {/* ============================================
          CONNECTED STATE - MAIN APP
          Shows payment widget and transaction history
          ============================================ */}
      {isConnected && (
        <section className="relative z-10 py-12 px-6">
          <div className="max-w-4xl mx-auto">
            {/* Tab navigation */}
            <div className="flex items-center justify-center gap-2 mb-8">
              <button
                onClick={() => setActiveTab('pay')}
                className={`px-6 py-3 rounded-xl font-medium transition-all ${
                  activeTab === 'pay'
                    ? 'bg-lazor-500 text-white shadow-lg shadow-lazor-500/25'
                    : 'bg-night-800 text-night-400 hover:text-white hover:bg-night-700'
                }`}
              >
                Send Payment
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-6 py-3 rounded-xl font-medium transition-all ${
                  activeTab === 'history'
                    ? 'bg-lazor-500 text-white shadow-lg shadow-lazor-500/25'
                    : 'bg-night-800 text-night-400 hover:text-white hover:bg-night-700'
                }`}
              >
                History
              </button>
            </div>

            {/* Tab content */}
            <div className="animate-fade-in">
              {activeTab === 'pay' ? <PaymentWidget /> : <TransactionHistory />}
            </div>
          </div>
        </section>
      )}

      {/* ============================================
          FEATURE SHOWCASE SECTION
          Demonstrates key Lazorkit SDK features
          ============================================ */}
      <FeatureShowcase />

      {/* ============================================
          FOOTER
          ============================================ */}
      <footer className="relative z-10 border-t border-night-800/50 py-8 px-6 mt-20">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-night-500 text-sm">
            Built with Lazorkit SDK • Deployed on Solana Devnet
          </p>
          <div className="flex items-center gap-6">
            <a 
              href="https://t.me/lazorkit" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-night-400 hover:text-white transition-colors text-sm"
            >
              Telegram
            </a>
            <a 
              href="https://docs.lazorkit.com" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-night-400 hover:text-white transition-colors text-sm"
            >
              Documentation
            </a>
            <a 
              href="https://github.com/lazor-kit/lazor-kit" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-night-400 hover:text-white transition-colors text-sm"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}

/**
 * Feature Pill Component
 * Small pill-shaped badge showing a feature with icon
 */
function FeaturePill({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>, label: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-night-800 border border-night-700 text-night-200">
      <Icon className="w-4 h-4 text-lazor-400" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

