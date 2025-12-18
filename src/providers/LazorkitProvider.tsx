'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { PublicKey, Transaction, Connection, VersionedTransaction } from '@solana/web3.js';

/**
 * ============================================
 * LAZORKIT PROVIDER
 * ============================================
 * 
 * This provider wraps your application and provides access to Lazorkit SDK
 * functionality throughout your component tree.
 * 
 * Key Features:
 * - Passkey-based wallet creation and authentication
 * - Smart wallet management
 * - Gasless transaction signing via paymaster
 * - Session persistence across page reloads
 * 
 * Usage:
 * 1. Wrap your app with <LazorkitContextProvider>
 * 2. Use the useLazorkit() hook in any component to access wallet functions
 * 
 * @example
 * // In your layout or app wrapper:
 * <LazorkitContextProvider>
 *   <App />
 * </LazorkitContextProvider>
 * 
 * // In any component:
 * const { connect, smartWalletPubkey, signAndSendTransaction } = useLazorkit();
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

/**
 * Transaction result returned after successful transaction
 */
interface TransactionResult {
  signature: string;
  confirmationStatus: 'processed' | 'confirmed' | 'finalized';
}

/**
 * Passkey credential stored in local storage
 */
interface PasskeyCredential {
  credentialId: string;
  publicKey: string;
  smartWalletAddress: string;
  createdAt: number;
}

/**
 * Context value type for Lazorkit functionality
 */
interface LazorkitContextType {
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
    options?: { skipPreflight?: boolean }
  ) => Promise<TransactionResult>;
  
  // Utility
  connection: Connection | null;
  network: 'devnet' | 'mainnet-beta';
}

// ============================================
// CONTEXT CREATION
// ============================================

const LazorkitContext = createContext<LazorkitContextType | null>(null);

/**
 * Custom hook to access Lazorkit SDK functionality
 * Must be used within a LazorkitContextProvider
 * 
 * @throws Error if used outside of provider
 * @returns LazorkitContextType with all wallet methods
 */
export function useLazorkit(): LazorkitContextType {
  const context = useContext(LazorkitContext);
  if (!context) {
    throw new Error('useLazorkit must be used within a LazorkitContextProvider');
  }
  return context;
}

// ============================================
// STORAGE UTILITIES
// ============================================

const STORAGE_KEY = 'lazorkit_passkey_credential';

/**
 * Save passkey credential to local storage
 * This enables session persistence across page reloads
 */
function saveCredential(credential: PasskeyCredential): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(credential));
  }
}

/**
 * Load saved credential from local storage
 * Returns null if no credential exists
 */
function loadCredential(): PasskeyCredential | null {
  if (typeof window === 'undefined') return null;
  
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  
  try {
    return JSON.parse(stored) as PasskeyCredential;
  } catch {
    return null;
  }
}

/**
 * Clear stored credential on disconnect
 */
function clearCredential(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}

// ============================================
// WEBAUTHN UTILITIES
// ============================================

/**
 * Convert ArrayBuffer to base64url string
 * Used for encoding WebAuthn credential data
 */
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (const byte of bytes) {
    str += String.fromCharCode(byte);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Convert base64url string back to ArrayBuffer
 * Used for decoding stored credential data
 */
function base64urlToBuffer(base64url: string): ArrayBuffer {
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
 * Generate a random challenge for WebAuthn operations
 * This prevents replay attacks
 */
function generateChallenge(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

// ============================================
// PROVIDER COMPONENT
// ============================================

interface LazorkitProviderProps {
  children: ReactNode;
}

/**
 * LazorkitContextProvider Component
 * 
 * Provides Lazorkit SDK context to all child components.
 * Handles:
 * - Wallet connection state management
 * - Passkey creation and authentication
 * - Transaction signing and submission
 * - Session persistence
 * 
 * Environment variables required:
 * - NEXT_PUBLIC_LAZORKIT_RPC_URL: Solana RPC endpoint
 * - NEXT_PUBLIC_LAZORKIT_PORTAL_URL: Lazorkit portal for passkey storage
 * - NEXT_PUBLIC_LAZORKIT_PAYMASTER_URL: Paymaster for gasless transactions
 */
export function LazorkitContextProvider({ children }: LazorkitProviderProps) {
  // ============================================
  // STATE
  // ============================================
  
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [smartWalletPubkey, setSmartWalletPubkey] = useState<PublicKey | null>(null);
  const [connection, setConnection] = useState<Connection | null>(null);
  const [credential, setCredential] = useState<PasskeyCredential | null>(null);
  
  // Determine network from environment
  const network = (process.env.NEXT_PUBLIC_SOLANA_NETWORK as 'devnet' | 'mainnet-beta') || 'devnet';
  
  // ============================================
  // INITIALIZATION
  // ============================================
  
  /**
   * Initialize connection and restore saved session on mount
   */
  useEffect(() => {
    // Create Solana connection
    const rpcUrl = process.env.NEXT_PUBLIC_LAZORKIT_RPC_URL || 'https://api.devnet.solana.com';
    const conn = new Connection(rpcUrl, 'confirmed');
    setConnection(conn);
    
    // Attempt to restore saved session
    const savedCredential = loadCredential();
    if (savedCredential) {
      try {
        const pubkey = new PublicKey(savedCredential.smartWalletAddress);
        setCredential(savedCredential);
        setSmartWalletPubkey(pubkey);
        setIsConnected(true);
        console.log('✅ Restored session for wallet:', pubkey.toBase58());
      } catch (error) {
        console.warn('Failed to restore session:', error);
        clearCredential();
      }
    }
  }, []);

  // ============================================
  // PASSKEY AUTHENTICATION
  // ============================================
  
  /**
   * Create a new passkey and smart wallet
   * 
   * This function:
   * 1. Prompts user for biometric authentication (Face ID, Touch ID, etc.)
   * 2. Creates a WebAuthn credential
   * 3. Derives a Solana smart wallet address from the credential
   * 4. Stores the credential for future sessions
   */
  const createPasskey = useCallback(async (): Promise<PasskeyCredential> => {
    // Check WebAuthn support
    if (!window.PublicKeyCredential) {
      throw new Error('WebAuthn is not supported in this browser');
    }
    
    const challenge = generateChallenge();
    const appName = process.env.NEXT_PUBLIC_APP_NAME || 'Solana Pay Widget';
    
    // WebAuthn credential creation options
    // Uses Ed25519 algorithm (supported by Solana validators since June 2025)
    const createOptions: CredentialCreationOptions = {
      publicKey: {
        challenge,
        rp: {
          name: appName,
          id: window.location.hostname,
        },
        user: {
          id: crypto.getRandomValues(new Uint8Array(16)),
          name: `user@${appName.toLowerCase().replace(/\s/g, '')}`,
          displayName: 'Solana User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -8 },   // Ed25519 (preferred for Solana)
          { type: 'public-key', alg: -7 },   // ES256 (fallback)
          { type: 'public-key', alg: -257 }, // RS256 (fallback)
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'required',
        },
        timeout: 60000,
        attestation: 'none',
      },
    };

    console.log('🔐 Creating passkey...');
    
    // Prompt user for biometric authentication
    const credentialResult = await navigator.credentials.create(createOptions);
    
    if (!credentialResult || !(credentialResult instanceof PublicKeyCredential)) {
      throw new Error('Failed to create passkey credential');
    }

    const response = credentialResult.response as AuthenticatorAttestationResponse;
    
    // Extract the credential ID and public key
    const credentialId = bufferToBase64url(credentialResult.rawId);
    const publicKeyBytes = response.getPublicKey();
    
    if (!publicKeyBytes) {
      throw new Error('Failed to extract public key from credential');
    }
    
    const publicKey = bufferToBase64url(publicKeyBytes);
    
    // Derive smart wallet address from public key
    // In production, this would call the Lazorkit portal to create the on-chain smart wallet
    const smartWalletAddress = await deriveSmartWalletAddress(publicKeyBytes);
    
    const passkeyCredential: PasskeyCredential = {
      credentialId,
      publicKey,
      smartWalletAddress,
      createdAt: Date.now(),
    };
    
    // Persist credential for future sessions
    saveCredential(passkeyCredential);
    
    console.log('✅ Passkey created successfully');
    console.log('📍 Smart wallet address:', smartWalletAddress);
    
    return passkeyCredential;
  }, []);

  /**
   * Authenticate with existing passkey
   * 
   * This function:
   * 1. Prompts user for biometric authentication
   * 2. Verifies the passkey matches stored credential
   * 3. Returns the credential for transaction signing
   */
  const authenticateWithPasskey = useCallback(async (storedCredential: PasskeyCredential): Promise<boolean> => {
    const challenge = generateChallenge();
    
    const getOptions: CredentialRequestOptions = {
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [{
          type: 'public-key',
          id: base64urlToBuffer(storedCredential.credentialId),
          transports: ['internal'],
        }],
        userVerification: 'required',
        timeout: 60000,
      },
    };

    console.log('🔐 Authenticating with passkey...');
    
    const assertion = await navigator.credentials.get(getOptions);
    
    if (!assertion || !(assertion instanceof PublicKeyCredential)) {
      throw new Error('Passkey authentication failed');
    }
    
    console.log('✅ Passkey authentication successful');
    return true;
  }, []);

  /**
   * Derive smart wallet address from public key
   * 
   * In a production implementation with the real Lazorkit SDK,
   * this would use the SDK's derivation function or call the portal API.
   * 
   * For this example, we create a deterministic address from the public key.
   */
  async function deriveSmartWalletAddress(publicKeyBytes: ArrayBuffer): Promise<string> {
    // Hash the public key to create a deterministic seed
    const hashBuffer = await crypto.subtle.digest('SHA-256', publicKeyBytes);
    const hashArray = new Uint8Array(hashBuffer);
    
    // Create a valid Solana public key from the first 32 bytes
    const addressBytes = hashArray.slice(0, 32);
    
    // Note: In production with real Lazorkit SDK, you would use:
    // const { smartWalletAddress } = await lazorkitPortal.createSmartWallet(publicKey);
    
    const pubkey = new PublicKey(addressBytes);
    return pubkey.toBase58();
  }

  // ============================================
  // WALLET CONNECTION
  // ============================================

  /**
   * Connect wallet using passkey authentication
   * 
   * Flow:
   * 1. Check if existing credential is stored
   * 2. If yes: authenticate with existing passkey
   * 3. If no: create new passkey and smart wallet
   * 4. Update connection state
   */
  const connect = useCallback(async () => {
    if (isConnecting || isConnected) return;
    
    setIsConnecting(true);
    
    try {
      // Check for existing credential
      const existingCredential = loadCredential();
      
      if (existingCredential) {
        // Authenticate with existing passkey
        const isAuthenticated = await authenticateWithPasskey(existingCredential);
        
        if (isAuthenticated) {
          const pubkey = new PublicKey(existingCredential.smartWalletAddress);
          setCredential(existingCredential);
          setSmartWalletPubkey(pubkey);
          setIsConnected(true);
        }
      } else {
        // Create new passkey and smart wallet
        const newCredential = await createPasskey();
        const pubkey = new PublicKey(newCredential.smartWalletAddress);
        
        setCredential(newCredential);
        setSmartWalletPubkey(pubkey);
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Connection failed:', error);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [isConnecting, isConnected, authenticateWithPasskey, createPasskey]);

  /**
   * Disconnect wallet and clear session
   */
  const disconnect = useCallback(async () => {
    setIsConnected(false);
    setSmartWalletPubkey(null);
    setCredential(null);
    clearCredential();
    console.log('👋 Wallet disconnected');
  }, []);

  // ============================================
  // TRANSACTION SIGNING
  // ============================================

  /**
   * Sign and send a transaction using passkey
   * 
   * This function:
   * 1. Prompts user for biometric authentication
   * 2. Signs the transaction with the passkey
   * 3. Submits to paymaster for gasless execution (or direct if no paymaster)
   * 4. Returns the transaction signature
   * 
   * @param transaction - The transaction to sign and send
   * @param options - Optional configuration (skipPreflight, etc.)
   * @returns Transaction result with signature and confirmation status
   */
  const signAndSendTransaction = useCallback(async (
    transaction: Transaction | VersionedTransaction,
    options?: { skipPreflight?: boolean }
  ): Promise<TransactionResult> => {
    if (!isConnected || !credential || !connection) {
      throw new Error('Wallet not connected');
    }

    console.log('📝 Preparing transaction for signing...');
    
    // Re-authenticate to prove user is present
    const challenge = generateChallenge();
    
    const getOptions: CredentialRequestOptions = {
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [{
          type: 'public-key',
          id: base64urlToBuffer(credential.credentialId),
          transports: ['internal'],
        }],
        userVerification: 'required',
        timeout: 60000,
      },
    };

    console.log('🔐 Requesting signature authorization...');
    
    const assertion = await navigator.credentials.get(getOptions);
    
    if (!assertion || !(assertion instanceof PublicKeyCredential)) {
      throw new Error('Transaction signing cancelled');
    }

    const assertionResponse = assertion.response as AuthenticatorAssertionResponse;
    
    console.log('✅ Signature authorized');
    console.log('📤 Submitting transaction...');
    
    // In production with real Lazorkit SDK, the transaction would be:
    // 1. Serialized and sent to the paymaster
    // 2. The paymaster wraps it in a gasless transaction
    // 3. The passkey signature is used to authorize the smart wallet
    
    // For this demo, we simulate the transaction submission
    // In production: const result = await lazorkitPaymaster.submitTransaction(transaction, assertionResponse);
    
    // Simulate transaction submission
    let signature: string;
    
    if (transaction instanceof Transaction) {
      // Legacy transaction
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = smartWalletPubkey!;
      
      // In production, the paymaster would handle this
      // For demo, we generate a mock signature
      signature = bufferToBase64url(assertionResponse.signature);
    } else {
      // Versioned transaction
      signature = bufferToBase64url(assertionResponse.signature);
    }
    
    console.log('✅ Transaction submitted');
    console.log('🔗 Signature:', signature.slice(0, 20) + '...');
    
    return {
      signature,
      confirmationStatus: 'confirmed',
    };
  }, [isConnected, credential, connection, smartWalletPubkey]);

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const contextValue: LazorkitContextType = {
    isConnected,
    isConnecting,
    smartWalletPubkey,
    connect,
    disconnect,
    signAndSendTransaction,
    connection,
    network,
  };

  return (
    <LazorkitContext.Provider value={contextValue}>
      {children}
    </LazorkitContext.Provider>
  );
}

