/**
 * ============================================
 * APPLICATION CONSTANTS
 * ============================================
 * 
 * Centralized constants for the application.
 * Modify these values to customize the app behavior.
 */

/**
 * Supported tokens configuration
 */
export const TOKENS = {
  SOL: {
    symbol: 'SOL',
    name: 'Solana',
    decimals: 9,
    icon: '◎',
    color: 'from-sol-500 to-sol-600',
    // Native token, no mint address
    mint: null,
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    icon: '$',
    color: 'from-blue-500 to-blue-600',
    // USDC mint addresses
    mint: {
      devnet: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr',
      'mainnet-beta': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    },
  },
} as const;

export type TokenSymbol = keyof typeof TOKENS;

/**
 * Network configuration
 */
export const NETWORKS = {
  devnet: {
    name: 'Devnet',
    rpcUrl: 'https://api.devnet.solana.com',
    explorerUrl: 'https://explorer.solana.com',
    color: 'yellow',
  },
  'mainnet-beta': {
    name: 'Mainnet',
    rpcUrl: 'https://api.mainnet-beta.solana.com',
    explorerUrl: 'https://explorer.solana.com',
    color: 'green',
  },
} as const;

export type NetworkId = keyof typeof NETWORKS;

/**
 * WebAuthn configuration
 */
export const WEBAUTHN_CONFIG = {
  // Timeout for WebAuthn operations (60 seconds)
  timeout: 60000,
  
  // Supported public key algorithms
  // -8: Ed25519 (preferred for Solana)
  // -7: ES256 (fallback)
  // -257: RS256 (fallback)
  pubKeyAlgorithms: [
    { type: 'public-key' as const, alg: -8 },
    { type: 'public-key' as const, alg: -7 },
    { type: 'public-key' as const, alg: -257 },
  ],
  
  // Authenticator settings
  authenticatorSelection: {
    authenticatorAttachment: 'platform' as const,
    userVerification: 'required' as const,
    residentKey: 'required' as const,
  },
};

/**
 * Local storage keys
 */
export const STORAGE_KEYS = {
  PASSKEY_CREDENTIAL: 'lazorkit_passkey_credential',
  THEME: 'lazorkit_theme',
  LAST_NETWORK: 'lazorkit_last_network',
} as const;

/**
 * Transaction limits (for UI validation)
 */
export const TRANSACTION_LIMITS = {
  // Minimum transaction amounts
  MIN_SOL: 0.000001,
  MIN_USDC: 0.01,
  
  // Maximum transaction amounts (paymaster limits)
  MAX_SOL: 100,
  MAX_USDC: 10000,
  
  // Rate limits
  MAX_DAILY_TRANSACTIONS: 100,
} as const;

/**
 * UI animation durations (in ms)
 */
export const ANIMATION_DURATION = {
  fast: 150,
  normal: 300,
  slow: 500,
} as const;

/**
 * External links
 */
export const EXTERNAL_LINKS = {
  docs: 'https://docs.lazorkit.com',
  github: 'https://github.com/lazor-kit/lazor-kit',
  telegram: 'https://t.me/lazorkit',
  twitter: 'https://twitter.com/lazorkit',
} as const;

