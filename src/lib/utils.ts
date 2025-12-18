import { clsx, type ClassValue } from 'clsx';

/**
 * ============================================
 * UTILITY FUNCTIONS
 * ============================================
 * 
 * Common utility functions used throughout the application.
 */

/**
 * Combine class names with clsx
 * Useful for conditional class application
 * 
 * @example
 * cn('base-class', isActive && 'active-class', className)
 */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/**
 * Format a Solana address for display
 * Truncates the middle of the address
 * 
 * @example
 * formatAddress('7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU')
 * // Returns: '7xKX...sAsU'
 */
export function formatAddress(address: string, chars = 4): string {
  if (!address) return '';
  if (address.length <= chars * 2) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/**
 * Format a number as currency with appropriate decimals
 * 
 * @example
 * formatAmount(1.234567, 'SOL') // '1.2346 SOL'
 * formatAmount(50.12, 'USDC')   // '50.12 USDC'
 */
export function formatAmount(amount: number, token: string): string {
  const decimals = token === 'SOL' ? 4 : 2;
  return `${amount.toFixed(decimals)} ${token}`;
}

/**
 * Format a timestamp as relative time
 * 
 * @example
 * formatRelativeTime(Date.now() / 1000 - 3600) // '1h ago'
 */
export function formatRelativeTime(timestamp: number): string {
  const now = Date.now() / 1000;
  const diff = now - timestamp;

  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  
  return new Date(timestamp * 1000).toLocaleDateString();
}

/**
 * Convert ArrayBuffer to base64url string
 * Used for WebAuthn credential encoding
 */
export function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (const byte of bytes) {
    str += String.fromCharCode(byte);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Convert base64url string to ArrayBuffer
 * Used for WebAuthn credential decoding
 */
export function base64urlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - base64.length % 4) % 4);
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Validate a Solana public key string
 */
export function isValidSolanaAddress(address: string): boolean {
  // Solana addresses are base58 encoded and 32-44 characters
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  return base58Regex.test(address);
}

/**
 * Sleep utility for async delays
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Truncate a string in the middle
 * Useful for transaction signatures
 */
export function truncateMiddle(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  
  const charsToShow = maxLength - 3; // Account for '...'
  const frontChars = Math.ceil(charsToShow / 2);
  const backChars = Math.floor(charsToShow / 2);
  
  return `${str.slice(0, frontChars)}...${str.slice(-backChars)}`;
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
      document.execCommand('copy');
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

/**
 * Get Solana explorer URL for a transaction or address
 */
export function getExplorerUrl(
  type: 'tx' | 'address',
  value: string,
  network: 'devnet' | 'mainnet-beta' = 'devnet'
): string {
  const baseUrl = 'https://explorer.solana.com';
  const path = type === 'tx' ? 'tx' : 'address';
  const cluster = network === 'mainnet-beta' ? '' : `?cluster=${network}`;
  
  return `${baseUrl}/${path}/${value}${cluster}`;
}

