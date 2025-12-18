'use client';

import { 
  Fingerprint, 
  Zap, 
  Shield, 
  Smartphone,
  RefreshCw,
  Globe,
  Code,
  Layers
} from 'lucide-react';

/**
 * ============================================
 * FEATURE SHOWCASE COMPONENT
 * ============================================
 * 
 * Displays the key features of Lazorkit SDK in an
 * attractive grid layout. This section helps developers
 * understand what the SDK offers.
 * 
 * Features highlighted:
 * - Passkey Authentication (WebAuthn)
 * - Gasless Transactions (Paymaster)
 * - Smart Wallets (Account Abstraction)
 * - Cross-Device Sync
 * - Developer Experience
 */

// Feature data with icons and descriptions
const features = [
  {
    icon: Fingerprint,
    title: 'Passkey Authentication',
    description: 'Secure, passwordless login using biometrics. Face ID, Touch ID, or Windows Hello — no seed phrases needed.',
    color: 'from-lazor-500 to-lazor-600',
    highlight: 'lazor',
  },
  {
    icon: Zap,
    title: 'Gasless Transactions',
    description: 'Users never need to hold SOL for gas fees. Transactions are sponsored by the paymaster.',
    color: 'from-yellow-500 to-orange-500',
    highlight: 'yellow',
  },
  {
    icon: Shield,
    title: 'Smart Wallets',
    description: 'Programmable smart wallets with built-in security features and account abstraction.',
    color: 'from-sol-500 to-sol-600',
    highlight: 'sol',
  },
  {
    icon: Smartphone,
    title: 'Cross-Platform',
    description: 'Works on any device with WebAuthn support — mobile, desktop, and even React Native.',
    color: 'from-blue-500 to-indigo-500',
    highlight: 'blue',
  },
  {
    icon: RefreshCw,
    title: 'Session Persistence',
    description: 'Users stay logged in across browser sessions. No need to re-authenticate every visit.',
    color: 'from-green-500 to-emerald-500',
    highlight: 'green',
  },
  {
    icon: Code,
    title: 'Developer Friendly',
    description: 'Simple React hooks API. Just wrap your app with a provider and start building.',
    color: 'from-purple-500 to-violet-500',
    highlight: 'purple',
  },
];

export function FeatureShowcase() {
  return (
    <section className="relative z-10 py-20 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">
            Why <span className="gradient-text">Lazorkit</span>?
          </h2>
          <p className="text-night-400 max-w-2xl mx-auto text-lg">
            Build Web3 apps with Web2-like user experience. 
            No wallet downloads, no seed phrases, no gas management.
          </p>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard 
              key={feature.title}
              {...feature}
              delay={index * 100}
            />
          ))}
        </div>

        {/* Code example section */}
        <div className="mt-20">
          <CodeExample />
        </div>
      </div>
    </section>
  );
}

/**
 * Individual feature card component
 */
interface FeatureCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  color: string;
  highlight: string;
  delay: number;
}

function FeatureCard({ icon: Icon, title, description, color, delay }: FeatureCardProps) {
  return (
    <div 
      className="group card p-6 hover:bg-night-800/50 transition-all duration-300 animate-slide-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Icon */}
      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 
                       group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
        <Icon className="w-6 h-6 text-white" />
      </div>

      {/* Content */}
      <h3 className="font-display font-semibold text-white text-lg mb-2">
        {title}
      </h3>
      <p className="text-night-400 text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}

/**
 * Code example showing SDK usage
 */
function CodeExample() {
  const codeSnippet = `// 1. Wrap your app with the provider
import { LazorkitProvider } from '@lazorkit/wallet';

function App() {
  return (
    <LazorkitProvider
      rpcUrl={process.env.LAZORKIT_RPC_URL}
      paymasterUrl={process.env.LAZORKIT_PAYMASTER_URL}
    >
      <YourApp />
    </LazorkitProvider>
  );
}

// 2. Use the wallet hook in any component
import { useWallet } from '@lazorkit/wallet';

function PayButton() {
  const { connect, signAndSendTransaction } = useWallet();
  
  const handlePayment = async () => {
    await connect(); // Prompts passkey authentication
    await signAndSendTransaction(transaction); // Gasless!
  };
  
  return <button onClick={handlePayment}>Pay Now</button>;
}`;

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-night-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <span className="text-sm text-night-400 font-mono">example.tsx</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-lazor-400" />
          <span className="text-xs text-night-400">Lazorkit SDK</span>
        </div>
      </div>

      {/* Code */}
      <div className="p-6 bg-night-950 overflow-x-auto">
        <pre className="font-mono text-sm leading-relaxed">
          <code className="language-typescript">
            {codeSnippet.split('\n').map((line, i) => (
              <div key={i} className="flex">
                <span className="w-8 text-night-600 select-none text-right pr-4">
                  {i + 1}
                </span>
                <span className="flex-1">
                  <CodeLine line={line} />
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-night-800 bg-night-900/50">
        <p className="text-sm text-night-400">
          <span className="text-lazor-400">💡 Tip:</span> This is all you need to add passkey authentication 
          and gasless transactions to your app!
        </p>
      </div>
    </div>
  );
}

/**
 * Syntax highlighting for code lines
 * Simple regex-based highlighting
 */
function CodeLine({ line }: { line: string }) {
  // Keywords
  const keywords = ['import', 'from', 'function', 'return', 'const', 'async', 'await'];
  // Strings (single and double quotes)
  const stringPattern = /(["'`].*?["'`])/g;
  // Comments
  const commentPattern = /(\/\/.*$)/;
  
  // Check for comment
  if (commentPattern.test(line)) {
    return <span className="text-night-500">{line}</span>;
  }

  // Process the line
  let result = line;
  
  // Highlight strings first
  const parts = result.split(stringPattern);
  
  return (
    <>
      {parts.map((part, i) => {
        // Check if it's a string
        if (/^["'`].*["'`]$/.test(part)) {
          return <span key={i} className="text-green-400">{part}</span>;
        }
        
        // Highlight keywords and other syntax
        let highlighted = part;
        
        // Keywords
        keywords.forEach(keyword => {
          const pattern = new RegExp(`\\b${keyword}\\b`, 'g');
          highlighted = highlighted.replace(pattern, `{{KW:${keyword}}}`);
        });
        
        // Function names
        highlighted = highlighted.replace(/(\w+)\(/g, '{{FN:$1}}(');
        
        // JSX tags
        highlighted = highlighted.replace(/<(\/?[\w]+)/g, '{{JSX:<$1}}');
        
        // Process highlights
        const tokens = highlighted.split(/({{.*?}})/);
        
        return tokens.map((token, j) => {
          if (token.startsWith('{{KW:')) {
            const kw = token.slice(5, -2);
            return <span key={`${i}-${j}`} className="text-purple-400">{kw}</span>;
          }
          if (token.startsWith('{{FN:')) {
            const fn = token.slice(5, -2);
            return <span key={`${i}-${j}`} className="text-blue-400">{fn}</span>;
          }
          if (token.startsWith('{{JSX:')) {
            const jsx = token.slice(6, -2);
            return <span key={`${i}-${j}`} className="text-orange-400">{jsx}</span>;
          }
          return <span key={`${i}-${j}`} className="text-night-200">{token}</span>;
        });
      })}
    </>
  );
}

