# Tutorial: Sending Gasless Transactions with Lazorkit SDK

This tutorial shows you how to send Solana transactions without requiring users to hold SOL for gas fees. This is a game-changer for user onboarding!

---

## Table of Contents

1. [Introduction](#introduction)
2. [How Gasless Transactions Work](#how-gasless-transactions-work)
3. [Prerequisites](#prerequisites)
4. [Step 1: Building the Transaction](#step-1-building-the-transaction)
5. [Step 2: Signing with Passkey](#step-2-signing-with-passkey)
6. [Step 3: Submitting via Paymaster](#step-3-submitting-via-paymaster)
7. [Step 4: Building a Payment Form](#step-4-building-a-payment-form)
8. [Complete Code Example](#complete-code-example)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)

---

## Introduction

### The Problem

Traditional Solana transactions require the user to:
1. Own some SOL to pay for transaction fees
2. Understand that fees are ~0.000005 SOL
3. Have enough SOL in their wallet before transacting

For new users, this is a massive friction point. They need to buy crypto before they can do anything.

### The Solution: Paymasters

A **paymaster** is a service that sponsors transaction fees on behalf of users. With Lazorkit:

```
User signs transaction with passkey
    → Paymaster receives the signed transaction
    → Paymaster wraps it and pays the fees
    → Transaction is submitted to Solana
    → User's action completes — no SOL needed!
```

---

## How Gasless Transactions Work

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Your App                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────────────────┐   │
│  │  User    │───>│ Passkey  │───>│  Transaction         │   │
│  │  Action  │    │  Sign    │    │  Builder             │   │
│  └──────────┘    └──────────┘    └──────────┬───────────┘   │
│                                              │               │
│                                              ▼               │
│                                   ┌──────────────────────┐   │
│                                   │  Signed Transaction  │   │
│                                   └──────────┬───────────┘   │
│                                              │               │
└──────────────────────────────────────────────┼───────────────┘
                                               │
                                               ▼
                              ┌─────────────────────────────┐
                              │        Lazorkit             │
                              │        Paymaster            │
                              ├─────────────────────────────┤
                              │  1. Verify signature        │
                              │  2. Check spending limits   │
                              │  3. Wrap transaction        │
                              │  4. Pay gas fee             │
                              │  5. Submit to Solana        │
                              └─────────────┬───────────────┘
                                            │
                                            ▼
                              ┌─────────────────────────────┐
                              │      Solana Network         │
                              │                             │
                              │   Transaction Confirmed!    │
                              └─────────────────────────────┘
```

### Key Concepts

1. **User Intent**: User signs the transaction data (not the full transaction)
2. **Paymaster Verification**: Paymaster validates the signature and checks limits
3. **Fee Sponsorship**: Paymaster pays the ~0.000005 SOL fee
4. **Execution**: Transaction is executed as if user sent it

---

## Prerequisites

- Completed [Tutorial 1: Passkey Wallet](./tutorial-passkey-wallet.md)
- A connected wallet (from Tutorial 1)
- Basic understanding of Solana transactions

---

## Step 1: Building the Transaction

First, let's create a simple SOL transfer transaction:

```typescript
import { 
  Transaction, 
  SystemProgram, 
  PublicKey,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';

/**
 * Build a SOL transfer transaction
 * 
 * @param fromPubkey - Sender's public key (smart wallet)
 * @param toPubkey - Recipient's public key
 * @param amount - Amount in SOL (not lamports)
 * @param connection - Solana connection for blockhash
 */
async function buildSolTransfer(
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  amount: number,
  connection: Connection
): Promise<Transaction> {
  // Convert SOL to lamports (1 SOL = 1,000,000,000 lamports)
  const lamports = Math.floor(amount * LAMPORTS_PER_SOL);

  // Create the transfer instruction
  const transferInstruction = SystemProgram.transfer({
    fromPubkey,
    toPubkey,
    lamports,
  });

  // Create a new transaction
  const transaction = new Transaction().add(transferInstruction);

  // Get a recent blockhash (required for all transactions)
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  
  // Set the fee payer (will be overridden by paymaster)
  transaction.feePayer = fromPubkey;

  return transaction;
}
```

### Building a Token Transfer

For SPL tokens (like USDC), use the token program:

```typescript
import { 
  createTransferInstruction,
  getAssociatedTokenAddress,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';

async function buildTokenTransfer(
  fromPubkey: PublicKey,
  toPubkey: PublicKey,
  mintAddress: PublicKey,
  amount: number,
  decimals: number,
  connection: Connection
): Promise<Transaction> {
  // Get the associated token accounts
  const fromTokenAccount = await getAssociatedTokenAddress(
    mintAddress,
    fromPubkey
  );
  
  const toTokenAccount = await getAssociatedTokenAddress(
    mintAddress,
    toPubkey
  );

  // Convert to smallest unit
  const tokenAmount = Math.floor(amount * Math.pow(10, decimals));

  // Create transfer instruction
  const transferInstruction = createTransferInstruction(
    fromTokenAccount,
    toTokenAccount,
    fromPubkey,
    tokenAmount,
  );

  const transaction = new Transaction().add(transferInstruction);
  
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = fromPubkey;

  return transaction;
}
```

---

## Step 2: Signing with Passkey

The user needs to authorize the transaction using their passkey:

```typescript
/**
 * Sign a transaction using passkey authentication
 * 
 * This function:
 * 1. Serializes the transaction
 * 2. Creates a WebAuthn assertion (signature)
 * 3. Returns the signature for the paymaster
 */
async function signWithPasskey(
  transaction: Transaction,
  credential: PasskeyCredential
): Promise<{
  signature: ArrayBuffer;
  authenticatorData: ArrayBuffer;
  clientDataJSON: ArrayBuffer;
}> {
  // Serialize the transaction to bytes
  const transactionBytes = transaction.serializeMessage();
  
  // Use transaction bytes as the challenge
  // This binds the signature to this specific transaction
  const challenge = transactionBytes;

  // Request WebAuthn assertion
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

  console.log('🔐 Requesting passkey signature...');

  // Prompt user for biometric verification
  const assertion = await navigator.credentials.get(getOptions);

  if (!assertion || !(assertion instanceof PublicKeyCredential)) {
    throw new Error('Passkey signature cancelled');
  }

  const response = assertion.response as AuthenticatorAssertionResponse;

  console.log('✅ Transaction signed with passkey');

  return {
    signature: response.signature,
    authenticatorData: response.authenticatorData,
    clientDataJSON: response.clientDataJSON,
  };
}
```

---

## Step 3: Submitting via Paymaster

Send the signed transaction to the Lazorkit paymaster:

```typescript
interface PaymasterResponse {
  signature: string;
  confirmationStatus: 'processed' | 'confirmed' | 'finalized';
}

/**
 * Submit a signed transaction to the paymaster
 * 
 * The paymaster will:
 * 1. Verify the passkey signature
 * 2. Wrap the transaction
 * 3. Pay the gas fees
 * 4. Submit to Solana
 */
async function submitToPaymaster(
  transaction: Transaction,
  passkeySignature: {
    signature: ArrayBuffer;
    authenticatorData: ArrayBuffer;
    clientDataJSON: ArrayBuffer;
  }
): Promise<PaymasterResponse> {
  const paymasterUrl = process.env.NEXT_PUBLIC_LAZORKIT_PAYMASTER_URL;
  
  if (!paymasterUrl) {
    throw new Error('Paymaster URL not configured');
  }

  console.log('📤 Submitting to paymaster...');

  const response = await fetch(`${paymasterUrl}/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      // Serialized transaction
      transaction: Buffer.from(
        transaction.serialize({ requireAllSignatures: false })
      ).toString('base64'),
      
      // Passkey signature data
      signature: bufferToBase64url(passkeySignature.signature),
      authenticatorData: bufferToBase64url(passkeySignature.authenticatorData),
      clientDataJSON: bufferToBase64url(passkeySignature.clientDataJSON),
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Paymaster submission failed');
  }

  const result = await response.json();
  
  console.log('✅ Transaction submitted!');
  console.log('🔗 Signature:', result.signature);

  return result;
}
```

### Putting It All Together

```typescript
/**
 * Complete gasless transaction flow
 */
async function sendGaslessTransaction(
  recipientAddress: string,
  amount: number,
  token: 'SOL' | 'USDC'
): Promise<string> {
  // Get wallet context
  const { smartWalletPubkey, connection } = useLazorkit();
  
  if (!smartWalletPubkey) {
    throw new Error('Wallet not connected');
  }

  // 1. Build the transaction
  const recipientPubkey = new PublicKey(recipientAddress);
  
  const transaction = token === 'SOL'
    ? await buildSolTransfer(smartWalletPubkey, recipientPubkey, amount, connection)
    : await buildTokenTransfer(
        smartWalletPubkey,
        recipientPubkey,
        new PublicKey('USDC_MINT_ADDRESS'),
        amount,
        6, // USDC decimals
        connection
      );

  // 2. Sign with passkey
  const credential = loadCredential();
  const passkeySignature = await signWithPasskey(transaction, credential);

  // 3. Submit to paymaster
  const result = await submitToPaymaster(transaction, passkeySignature);

  return result.signature;
}
```

---

## Step 4: Building a Payment Form

Here's a complete payment form component:

```typescript
// src/components/PaymentForm.tsx

'use client';

import { useState } from 'react';
import { useLazorkit } from '@/providers/LazorkitProvider';
import { PublicKey } from '@solana/web3.js';
import { toast } from 'sonner';

export function PaymentForm() {
  const { smartWalletPubkey, signAndSendTransaction, isConnected } = useLazorkit();
  
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Validate Solana address
  const isValidAddress = (address: string): boolean => {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isConnected || !smartWalletPubkey) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!isValidAddress(recipient)) {
      toast.error('Invalid recipient address');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error('Invalid amount');
      return;
    }

    setIsLoading(true);

    try {
      // Build and send the transaction
      const signature = await sendGaslessTransaction(recipient, amountNum, 'SOL');
      
      toast.success('Payment sent!', {
        description: `Transaction: ${signature.slice(0, 8)}...`,
      });

      // Reset form
      setRecipient('');
      setAmount('');
    } catch (error) {
      toast.error('Payment failed', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          Recipient Address
        </label>
        <input
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="Enter Solana address..."
          className="w-full px-4 py-3 rounded-lg border"
          disabled={isLoading}
        />
        {recipient && !isValidAddress(recipient) && (
          <p className="mt-1 text-sm text-red-500">Invalid address</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Amount (SOL)
        </label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          step="any"
          min="0"
          className="w-full px-4 py-3 rounded-lg border"
          disabled={isLoading}
        />
      </div>

      <button
        type="submit"
        disabled={isLoading || !isConnected}
        className="w-full py-3 bg-purple-600 text-white rounded-lg
                   hover:bg-purple-700 disabled:opacity-50"
      >
        {isLoading ? 'Sending...' : 'Send Payment (Gasless)'}
      </button>

      <p className="text-center text-sm text-gray-500">
        💡 No SOL needed for gas fees — we cover them!
      </p>
    </form>
  );
}
```

---

## Complete Code Example

The complete implementation can be found in:
- `src/components/PaymentWidget.tsx` - Full payment widget
- `src/providers/LazorkitProvider.tsx` - signAndSendTransaction method

---

## Best Practices

### 1. Transaction Validation

Always validate before submitting:

```typescript
// Check amount is reasonable
if (amount <= 0 || amount > MAX_AMOUNT) {
  throw new Error('Invalid amount');
}

// Check recipient is valid
try {
  new PublicKey(recipient);
} catch {
  throw new Error('Invalid recipient address');
}
```

### 2. Error Handling

Provide clear feedback for common errors:

```typescript
try {
  await sendTransaction();
} catch (error) {
  if (error.message.includes('insufficient')) {
    toast.error('Insufficient balance');
  } else if (error.message.includes('cancelled')) {
    toast.info('Transaction cancelled');
  } else if (error.message.includes('rate limit')) {
    toast.error('Too many requests. Please wait.');
  } else {
    toast.error('Transaction failed');
  }
}
```

### 3. Loading States

Show clear progress indicators:

```typescript
const [status, setStatus] = useState<
  'idle' | 'building' | 'signing' | 'submitting' | 'confirming'
>('idle');

// Update status at each step
setStatus('building');
const tx = await buildTransaction();

setStatus('signing');
const sig = await signWithPasskey(tx);

setStatus('submitting');
const result = await submitToPaymaster(tx, sig);

setStatus('confirming');
await waitForConfirmation(result.signature);

setStatus('idle');
```

### 4. Transaction Limits

Respect paymaster limits:

```typescript
const DAILY_LIMIT = 10; // Example: 10 transactions per day
const AMOUNT_LIMIT = 100; // Example: Max 100 SOL per transaction

// Check limits before submitting
const todaysTransactions = await getTodaysTransactionCount();
if (todaysTransactions >= DAILY_LIMIT) {
  throw new Error('Daily transaction limit reached');
}
```

---

## Troubleshooting

### "Paymaster rejected transaction"

**Possible causes:**
- Amount exceeds limits
- Daily quota exceeded
- Invalid signature

**Solution:** Check paymaster limits and try a smaller amount

### "Transaction expired"

**Cause:** Blockhash became too old before submission

**Solution:** Get a fresh blockhash right before signing:

```typescript
const { blockhash } = await connection.getLatestBlockhash('finalized');
transaction.recentBlockhash = blockhash;
```

### "Signature verification failed"

**Cause:** Passkey signature doesn't match the credential

**Solution:** Ensure you're using the correct credential ID:

```typescript
allowCredentials: [{
  type: 'public-key',
  id: base64urlToBuffer(credential.credentialId), // Must match!
}]
```

---

## Next Steps

You now have gasless transactions working! Consider:

1. Adding **transaction status tracking** with websocket subscriptions
2. Implementing **retry logic** for failed transactions
3. Adding **receipt UI** with transaction details
4. Building **batch transactions** for multiple operations

---

## Resources

- [Solana Transaction Structure](https://docs.solana.com/developing/programming-model/transactions)
- [Lazorkit Paymaster Docs](https://docs.lazorkit.com/paymaster)
- [SPL Token Program](https://spl.solana.com/token)

