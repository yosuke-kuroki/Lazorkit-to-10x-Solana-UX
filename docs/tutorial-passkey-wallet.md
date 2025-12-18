# Tutorial: Creating a Passkey-Based Wallet with Lazorkit SDK

This tutorial walks you through implementing passkey authentication for Solana wallet creation using the Lazorkit SDK. By the end, you'll have a complete understanding of how to let users create and authenticate wallets using biometrics.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Prerequisites](#prerequisites)
3. [Understanding Passkeys](#understanding-passkeys)
4. [Step 1: Setting Up the Provider](#step-1-setting-up-the-provider)
5. [Step 2: Creating the Wallet Hook](#step-2-creating-the-wallet-hook)
6. [Step 3: Implementing Passkey Creation](#step-3-implementing-passkey-creation)
7. [Step 4: Building the Connect UI](#step-4-building-the-connect-ui)
8. [Step 5: Session Persistence](#step-5-session-persistence)
9. [Complete Code Example](#complete-code-example)
10. [Troubleshooting](#troubleshooting)

---

## Introduction

Traditional blockchain wallets require users to manage seed phrases — a UX nightmare that's kept mainstream users away from Web3. Passkeys solve this by using the secure enclave already built into modern devices.

### What You'll Build

A wallet connection flow that:
- ✅ Creates wallets with Face ID, Touch ID, or Windows Hello
- ✅ No seed phrases or passwords
- ✅ Persists sessions across browser refreshes
- ✅ Works on mobile and desktop

### How It Works

```
User clicks "Connect" 
    → Browser prompts for biometric
    → Device creates a cryptographic key pair
    → Public key derives a Solana smart wallet address
    → User is connected!
```

---

## Prerequisites

- Node.js 18+
- A Next.js 14 project (or React with Vite)
- Basic understanding of React hooks
- A device with biometric authentication (or security key)

---

## Understanding Passkeys

Passkeys use the **WebAuthn** standard to create cryptographic credentials tied to a user's device. Key concepts:

### Public Key Cryptography
- A **private key** stays securely on the device (never leaves the secure enclave)
- A **public key** is derived and can be shared
- Solana uses this public key to identify the user's wallet

### Ed25519 on Solana
Since June 2025, Solana validators support the Ed25519 algorithm for passkey signatures. This means passkey credentials can directly sign Solana transactions!

### Resident vs Non-Resident Keys
- **Resident keys** (discoverable): Stored on device, can be used without knowing credential ID
- **Non-resident keys**: Require the credential ID to be stored by the app

For wallets, we use **resident keys** for the best UX.

---

## Step 1: Setting Up the Provider

First, create a context provider that wraps your application:

```typescript
// src/providers/LazorkitProvider.tsx

'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { PublicKey, Connection } from '@solana/web3.js';

// Define the context type
interface LazorkitContextType {
  isConnected: boolean;
  isConnecting: boolean;
  smartWalletPubkey: PublicKey | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  connection: Connection | null;
}

// Create the context
const LazorkitContext = createContext<LazorkitContextType | null>(null);

// Custom hook to use the context
export function useLazorkit() {
  const context = useContext(LazorkitContext);
  if (!context) {
    throw new Error('useLazorkit must be used within LazorkitContextProvider');
  }
  return context;
}

// Provider component
export function LazorkitContextProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [smartWalletPubkey, setSmartWalletPubkey] = useState<PublicKey | null>(null);
  
  // Initialize Solana connection
  const connection = new Connection(
    process.env.NEXT_PUBLIC_LAZORKIT_RPC_URL || 'https://api.devnet.solana.com'
  );

  // We'll implement these methods in the next steps
  const connect = async () => { /* ... */ };
  const disconnect = async () => { /* ... */ };

  return (
    <LazorkitContext.Provider value={{
      isConnected,
      isConnecting,
      smartWalletPubkey,
      connect,
      disconnect,
      connection,
    }}>
      {children}
    </LazorkitContext.Provider>
  );
}
```

Wrap your app with the provider:

```typescript
// src/app/layout.tsx

import { LazorkitContextProvider } from '@/providers/LazorkitProvider';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <LazorkitContextProvider>
          {children}
        </LazorkitContextProvider>
      </body>
    </html>
  );
}
```

---

## Step 2: Creating the Wallet Hook

Define a type for storing passkey credentials:

```typescript
// Types for passkey storage
interface PasskeyCredential {
  credentialId: string;      // Unique ID for the credential
  publicKey: string;         // Base64url encoded public key
  smartWalletAddress: string; // Derived Solana address
  createdAt: number;         // Timestamp for debugging
}

// Storage key for localStorage
const STORAGE_KEY = 'lazorkit_passkey_credential';
```

Add utility functions for encoding/decoding:

```typescript
// Convert ArrayBuffer to base64url (URL-safe base64)
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (const byte of bytes) {
    str += String.fromCharCode(byte);
  }
  return btoa(str)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Convert base64url back to ArrayBuffer
function base64urlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const padding = '='.repeat((4 - base64.length % 4) % 4);
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Generate random challenge for WebAuthn
function generateChallenge(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}
```

---

## Step 3: Implementing Passkey Creation

The core function that creates a new passkey:

```typescript
async function createPasskey(): Promise<PasskeyCredential> {
  // Check browser support
  if (!window.PublicKeyCredential) {
    throw new Error('WebAuthn is not supported in this browser');
  }

  // Generate a random challenge (prevents replay attacks)
  const challenge = generateChallenge();
  
  // App name shown in the passkey prompt
  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'My Solana App';

  // WebAuthn credential creation options
  const createOptions: CredentialCreationOptions = {
    publicKey: {
      // Random challenge
      challenge,
      
      // Relying Party (your app)
      rp: {
        name: appName,
        id: window.location.hostname,
      },
      
      // User information
      user: {
        id: crypto.getRandomValues(new Uint8Array(16)),
        name: `user@${appName.toLowerCase().replace(/\s/g, '')}`,
        displayName: 'Solana User',
      },
      
      // Supported algorithms (Ed25519 preferred for Solana)
      pubKeyCredParams: [
        { type: 'public-key', alg: -8 },   // Ed25519
        { type: 'public-key', alg: -7 },   // ES256 (fallback)
        { type: 'public-key', alg: -257 }, // RS256 (fallback)
      ],
      
      // Authenticator requirements
      authenticatorSelection: {
        // Use platform authenticator (built-in biometrics)
        authenticatorAttachment: 'platform',
        // Require user verification (biometric/PIN)
        userVerification: 'required',
        // Create a discoverable credential
        residentKey: 'required',
      },
      
      // 60 second timeout
      timeout: 60000,
      
      // We don't need attestation for this use case
      attestation: 'none',
    },
  };

  console.log('🔐 Creating passkey...');

  // Prompt user for biometric authentication
  const credential = await navigator.credentials.create(createOptions);

  if (!credential || !(credential instanceof PublicKeyCredential)) {
    throw new Error('Failed to create passkey');
  }

  // Extract credential data
  const response = credential.response as AuthenticatorAttestationResponse;
  const credentialId = bufferToBase64url(credential.rawId);
  const publicKeyBytes = response.getPublicKey();

  if (!publicKeyBytes) {
    throw new Error('Failed to extract public key');
  }

  const publicKey = bufferToBase64url(publicKeyBytes);

  // Derive Solana smart wallet address from public key
  const smartWalletAddress = await deriveSmartWalletAddress(publicKeyBytes);

  // Create credential object
  const passkeyCredential: PasskeyCredential = {
    credentialId,
    publicKey,
    smartWalletAddress,
    createdAt: Date.now(),
  };

  // Save to localStorage for session persistence
  localStorage.setItem(STORAGE_KEY, JSON.stringify(passkeyCredential));

  console.log('✅ Passkey created!');
  console.log('📍 Smart wallet:', smartWalletAddress);

  return passkeyCredential;
}

// Derive Solana address from public key
async function deriveSmartWalletAddress(publicKeyBytes: ArrayBuffer): Promise<string> {
  // Hash the public key to create a deterministic seed
  const hashBuffer = await crypto.subtle.digest('SHA-256', publicKeyBytes);
  const hashArray = new Uint8Array(hashBuffer);
  
  // Use first 32 bytes as the address
  const addressBytes = hashArray.slice(0, 32);
  const pubkey = new PublicKey(addressBytes);
  
  return pubkey.toBase58();
}
```

---

## Step 4: Building the Connect UI

Create a connect button component:

```typescript
// src/components/WalletConnect.tsx

'use client';

import { useLazorkit } from '@/providers/LazorkitProvider';
import { Fingerprint, Loader2 } from 'lucide-react';

export function WalletConnect() {
  const { 
    isConnected, 
    isConnecting, 
    smartWalletPubkey, 
    connect, 
    disconnect 
  } = useLazorkit();

  // Format address for display (truncate middle)
  const formatAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  // Connected state
  if (isConnected && smartWalletPubkey) {
    return (
      <div className="flex items-center gap-3 p-4 bg-gray-100 rounded-lg">
        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-teal-500" />
        <div>
          <p className="text-sm text-gray-500">Connected</p>
          <p className="font-mono font-medium">
            {formatAddress(smartWalletPubkey.toBase58())}
          </p>
        </div>
        <button 
          onClick={disconnect}
          className="ml-auto text-red-500 hover:text-red-600"
        >
          Disconnect
        </button>
      </div>
    );
  }

  // Connect button
  return (
    <button
      onClick={connect}
      disabled={isConnecting}
      className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg
                 hover:bg-purple-700 disabled:opacity-50"
    >
      {isConnecting ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          Connecting...
        </>
      ) : (
        <>
          <Fingerprint className="w-5 h-5" />
          Connect with Passkey
        </>
      )}
    </button>
  );
}
```

---

## Step 5: Session Persistence

Restore the session when the app loads:

```typescript
// In your provider component

useEffect(() => {
  // Try to restore saved session
  const savedCredential = localStorage.getItem(STORAGE_KEY);
  
  if (savedCredential) {
    try {
      const credential = JSON.parse(savedCredential) as PasskeyCredential;
      const pubkey = new PublicKey(credential.smartWalletAddress);
      
      // Restore state
      setSmartWalletPubkey(pubkey);
      setIsConnected(true);
      
      console.log('✅ Session restored:', pubkey.toBase58());
    } catch (error) {
      console.warn('Failed to restore session:', error);
      localStorage.removeItem(STORAGE_KEY);
    }
  }
}, []);
```

---

## Complete Code Example

See the full implementation in:
- `src/providers/LazorkitProvider.tsx` - Complete provider with all methods
- `src/components/WalletConnect.tsx` - UI component with all variants

---

## Troubleshooting

### "WebAuthn is not supported"

**Cause**: Browser doesn't support WebAuthn API
**Solution**: Use Chrome, Safari, Firefox, or Edge. Ensure HTTPS in production.

### "User cancelled the operation"

**Cause**: User dismissed the biometric prompt
**Solution**: Catch this error and show a friendly message:

```typescript
try {
  await connect();
} catch (error) {
  if (error.name === 'NotAllowedError') {
    toast.info('Authentication cancelled. Please try again.');
  }
}
```

### "Platform authenticator not available"

**Cause**: Device doesn't have biometric hardware
**Solution**: Allow cross-platform authenticators as fallback:

```typescript
authenticatorSelection: {
  authenticatorAttachment: 'platform', // Change to 'cross-platform' for USB keys
  // ...
}
```

### Session not persisting

**Cause**: localStorage is blocked or cleared
**Solution**: 
- Check browser privacy settings
- Use sessionStorage as fallback
- Consider IndexedDB for larger data

---

## Next Steps

Now that you have passkey authentication working:

1. **[Tutorial 2: Gasless Transactions](./tutorial-gasless-transactions.md)** - Send transactions without gas fees
2. Add error boundaries for production robustness
3. Implement passkey recovery flows
4. Add support for multiple passkeys per account

---

## Resources

- [WebAuthn Specification](https://www.w3.org/TR/webauthn-2/)
- [Lazorkit Documentation](https://docs.lazorkit.com)
- [Solana Ed25519 Support](https://solana.com)

