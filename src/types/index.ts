/**
 * ============================================
 * TYPE DEFINITIONS
 * ============================================
 * 
 * Shared TypeScript types for the application.
 */

import { PublicKey, Connection, Transaction, VersionedTransaction } from '@solana/web3.js';

/**
 * Passkey credential stored in local storage
 */
export interface PasskeyCredential {
  /** Base64url encoded credential ID */
  credentialId: string;
  /** Base64url encoded public key */
  publicKey: string;
  /** Derived Solana smart wallet address */
  smartWalletAddress: string;
  /** Creation timestamp (Unix ms) */
  createdAt: number;
}

/**
 * Transaction result from signAndSendTransaction
 */
export interface TransactionResult {
  /** Transaction signature (base58 encoded) */
  signature: string;
  /** Confirmation status */
  confirmationStatus: 'processed' | 'confirmed' | 'finalized';
}

/**
 * Lazorkit wallet context type
 */
export interface LazorkitWalletContext {
  // Connection state
  isConnected: boolean;
  isConnecting: boolean;
  smartWalletPubkey: PublicKey | null;
  
  // Connection methods
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  
  // Transaction methods
  signAndSendTransaction: (
    transaction: Transaction | VersionedTransaction,
    options?: SignAndSendOptions
  ) => Promise<TransactionResult>;
  
  // Utilities
  connection: Connection | null;
  network: NetworkType;
}

/**
 * Options for signAndSendTransaction
 */
export interface SignAndSendOptions {
  /** Skip preflight simulation */
  skipPreflight?: boolean;
  /** Maximum retries */
  maxRetries?: number;
}

/**
 * Network type
 */
export type NetworkType = 'devnet' | 'mainnet-beta';

/**
 * Token information
 */
export interface TokenInfo {
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  color: string;
  mint?: string | null;
}

/**
 * Transaction for display
 */
export interface DisplayTransaction {
  signature: string;
  type: 'sent' | 'received';
  amount: number;
  token: string;
  timestamp: number;
  status: 'confirmed' | 'finalized' | 'failed';
  counterparty: string;
}

/**
 * Transaction status during submission
 */
export type TransactionStatus = 
  | 'idle'
  | 'preparing'
  | 'signing'
  | 'sending'
  | 'confirming'
  | 'success'
  | 'error';

/**
 * Payment form state
 */
export interface PaymentFormState {
  token: string;
  amount: string;
  recipient: string;
  memo?: string;
}

/**
 * WebAuthn assertion response
 */
export interface PasskeyAssertion {
  signature: ArrayBuffer;
  authenticatorData: ArrayBuffer;
  clientDataJSON: ArrayBuffer;
}

/**
 * Component variant types
 */
export type WalletConnectVariant = 'hero' | 'compact' | 'full';

/**
 * Toast notification type
 */
export interface ToastNotification {
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

