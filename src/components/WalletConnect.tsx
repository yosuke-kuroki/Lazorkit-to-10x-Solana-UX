'use client';

import { useState } from 'react';
import { useLazorkit } from '@/providers/LazorkitProvider';
import { toast } from 'sonner';
import { 
  Fingerprint, 
  LogOut, 
  Loader2, 
  Copy, 
  Check,
  Wallet,
  ChevronDown
} from 'lucide-react';

/**
 * ============================================
 * WALLET CONNECT COMPONENT
 * ============================================
 * 
 * This component handles the passkey-based wallet connection flow.
 * It demonstrates:
 * 1. Creating a new passkey wallet
 * 2. Connecting with existing passkey
 * 3. Displaying connected wallet info
 * 4. Disconnecting
 * 
 * Props:
 * - variant: 'hero' | 'compact' | 'full' - Controls the visual style
 * 
 * @example
 * // Hero variant for landing pages
 * <WalletConnect variant="hero" />
 * 
 * // Compact variant for headers
 * <WalletConnect variant="compact" />
 */

interface WalletConnectProps {
  variant?: 'hero' | 'compact' | 'full';
}

export function WalletConnect({ variant = 'full' }: WalletConnectProps) {
  const { 
    isConnected, 
    isConnecting, 
    smartWalletPubkey, 
    connect, 
    disconnect,
    network 
  } = useLazorkit();
  
  const [copied, setCopied] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  /**
   * Handle wallet connection
   * Shows appropriate toast messages for success/failure
   */
  const handleConnect = async () => {
    try {
      await connect();
      toast.success('Wallet connected!', {
        description: 'Your passkey wallet is ready to use.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed';
      toast.error('Connection failed', {
        description: message,
      });
    }
  };

  /**
   * Handle wallet disconnection
   */
  const handleDisconnect = async () => {
    await disconnect();
    setShowDropdown(false);
    toast.success('Wallet disconnected');
  };

  /**
   * Copy wallet address to clipboard
   */
  const copyAddress = async () => {
    if (!smartWalletPubkey) return;
    
    await navigator.clipboard.writeText(smartWalletPubkey.toBase58());
    setCopied(true);
    toast.success('Address copied!');
    
    setTimeout(() => setCopied(false), 2000);
  };

  /**
   * Format address for display (truncate middle)
   */
  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  // ============================================
  // HERO VARIANT
  // Large, prominent button for landing pages
  // ============================================
  if (variant === 'hero') {
    if (isConnected && smartWalletPubkey) {
      return (
        <div className="inline-flex items-center gap-3 px-6 py-4 rounded-2xl bg-night-800 border border-night-700">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-lazor-500 to-sol-500 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-sm text-night-400">Connected</p>
            <p className="font-mono text-white">{formatAddress(smartWalletPubkey.toBase58())}</p>
          </div>
        </div>
      );
    }

    return (
      <button
        onClick={handleConnect}
        disabled={isConnecting}
        className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-2xl
                   bg-gradient-to-r from-lazor-600 to-lazor-500
                   hover:from-lazor-500 hover:to-lazor-400
                   text-white font-semibold text-lg
                   shadow-xl shadow-lazor-500/30 hover:shadow-lazor-500/50
                   transition-all duration-300
                   disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {isConnecting ? (
          <>
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <Fingerprint className="w-6 h-6 group-hover:scale-110 transition-transform" />
            <span>Connect with Passkey</span>
          </>
        )}
        
        {/* Glow effect on hover */}
        <div className="absolute inset-0 rounded-2xl bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    );
  }

  // ============================================
  // COMPACT VARIANT
  // Small button for header navigation
  // ============================================
  if (variant === 'compact') {
    if (isConnected && smartWalletPubkey) {
      return (
        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-night-800 border border-night-700 hover:border-night-600 transition-colors"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-lazor-500 to-sol-500 flex items-center justify-center">
              <Wallet className="w-3 h-3 text-white" />
            </div>
            <span className="font-mono text-sm text-white">
              {formatAddress(smartWalletPubkey.toBase58())}
            </span>
            <ChevronDown className={`w-4 h-4 text-night-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown menu */}
          {showDropdown && (
            <>
              {/* Backdrop to close dropdown */}
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowDropdown(false)} 
              />
              
              <div className="absolute right-0 top-full mt-2 z-50 w-64 p-4 rounded-xl bg-night-800 border border-night-700 shadow-xl animate-slide-down">
                {/* Network badge */}
                <div className="flex items-center gap-2 mb-4">
                  <div className={`w-2 h-2 rounded-full ${network === 'devnet' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                  <span className="text-xs text-night-400 uppercase tracking-wide">
                    {network}
                  </span>
                </div>

                {/* Full address with copy */}
                <div className="mb-4">
                  <p className="text-xs text-night-500 mb-1">Wallet Address</p>
                  <button
                    onClick={copyAddress}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-night-900 hover:bg-night-700 transition-colors group"
                  >
                    <span className="font-mono text-sm text-night-300 truncate">
                      {smartWalletPubkey.toBase58()}
                    </span>
                    {copied ? (
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0 ml-2" />
                    ) : (
                      <Copy className="w-4 h-4 text-night-500 group-hover:text-white flex-shrink-0 ml-2" />
                    )}
                  </button>
                </div>

                {/* Disconnect button */}
                <button
                  onClick={handleDisconnect}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm font-medium">Disconnect</span>
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    return (
      <button
        onClick={handleConnect}
        disabled={isConnecting}
        className="flex items-center gap-2 px-4 py-2 rounded-xl
                   bg-gradient-to-r from-lazor-600 to-lazor-500
                   hover:from-lazor-500 hover:to-lazor-400
                   text-white font-medium text-sm
                   transition-all duration-200
                   disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {isConnecting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Fingerprint className="w-4 h-4" />
        )}
        <span>{isConnecting ? 'Connecting...' : 'Connect'}</span>
      </button>
    );
  }

  // ============================================
  // FULL VARIANT (default)
  // Full-featured card with all wallet info
  // ============================================
  if (isConnected && smartWalletPubkey) {
    return (
      <div className="card p-6">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-lazor-500 to-sol-500 flex items-center justify-center shadow-lg shadow-lazor-500/25">
              <Wallet className="w-7 h-7 text-white" />
            </div>
            
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-2 h-2 rounded-full ${network === 'devnet' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                <span className="text-xs text-night-400 uppercase tracking-wide">
                  Connected • {network}
                </span>
              </div>
              <p className="font-display font-semibold text-white text-lg">
                Smart Wallet
              </p>
            </div>
          </div>

          {/* Disconnect button */}
          <button
            onClick={handleDisconnect}
            className="p-2 rounded-lg text-night-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Disconnect wallet"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        {/* Address display */}
        <div className="p-4 rounded-xl bg-night-950 border border-night-800">
          <p className="text-xs text-night-500 mb-2">Wallet Address</p>
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-sm text-white truncate">
              {smartWalletPubkey.toBase58()}
            </p>
            <button
              onClick={copyAddress}
              className="p-2 rounded-lg bg-night-800 hover:bg-night-700 transition-colors"
              title="Copy address"
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4 text-night-400" />
              )}
            </button>
          </div>
        </div>

        {/* Passkey info */}
        <div className="mt-4 flex items-center gap-2 text-night-400">
          <Fingerprint className="w-4 h-4 text-lazor-400" />
          <span className="text-sm">Secured with Passkey</span>
        </div>
      </div>
    );
  }

  // Not connected - show connect card
  return (
    <div className="card p-6">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-14 h-14 rounded-2xl bg-night-800 border border-night-700 flex items-center justify-center">
          <Fingerprint className="w-7 h-7 text-lazor-400" />
        </div>
        <div>
          <p className="font-display font-semibold text-white text-lg">
            Connect Wallet
          </p>
          <p className="text-sm text-night-400">
            Use passkey authentication
          </p>
        </div>
      </div>

      <p className="text-night-400 text-sm mb-6">
        Connect using your device&apos;s biometric authentication (Face ID, Touch ID, or Windows Hello). 
        No wallet app or seed phrase needed.
      </p>

      <button
        onClick={handleConnect}
        disabled={isConnecting}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {isConnecting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <Fingerprint className="w-5 h-5" />
            <span>Connect with Passkey</span>
          </>
        )}
      </button>
    </div>
  );
}

