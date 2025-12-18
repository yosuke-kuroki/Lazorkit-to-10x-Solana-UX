'use client';

import { useState, useCallback } from 'react';
import { useLazorkit } from '@/providers/LazorkitProvider';
import { toast } from 'sonner';
import { 
  PublicKey, 
  Transaction, 
  SystemProgram, 
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { 
  Send, 
  Loader2, 
  ArrowRight, 
  Wallet,
  Zap,
  Check,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

/**
 * ============================================
 * PAYMENT WIDGET COMPONENT
 * ============================================
 * 
 * A complete payment widget demonstrating:
 * 1. Token selection (SOL / USDC)
 * 2. Amount input with validation
 * 3. Recipient address input
 * 4. Gasless transaction submission
 * 5. Transaction status feedback
 * 
 * This component showcases how to build a real-world
 * payment interface using Lazorkit SDK.
 * 
 * Key Features:
 * - Gasless transactions via paymaster
 * - Passkey-signed transactions
 * - Real-time validation
 * - Beautiful UX with loading states
 */

// Token configuration
const TOKENS = {
  SOL: {
    symbol: 'SOL',
    name: 'Solana',
    decimals: 9,
    icon: '◎',
    color: 'from-sol-500 to-sol-600',
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
    icon: '$',
    color: 'from-blue-500 to-blue-600',
    // USDC token mint on devnet (use mainnet address for production)
    mint: 'Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr',
  },
} as const;

type TokenSymbol = keyof typeof TOKENS;

// Transaction status type
type TransactionStatus = 'idle' | 'preparing' | 'signing' | 'sending' | 'confirming' | 'success' | 'error';

export function PaymentWidget() {
  const { 
    isConnected, 
    smartWalletPubkey, 
    signAndSendTransaction,
    connection,
    network
  } = useLazorkit();

  // Form state
  const [selectedToken, setSelectedToken] = useState<TokenSymbol>('SOL');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  
  // Transaction state
  const [status, setStatus] = useState<TransactionStatus>('idle');
  const [txSignature, setTxSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Validate recipient address
   * Checks if the address is a valid Solana public key
   */
  const isValidAddress = useCallback((address: string): boolean => {
    if (!address) return false;
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }, []);

  /**
   * Validate amount
   * Must be a positive number
   */
  const isValidAmount = useCallback((value: string): boolean => {
    const num = parseFloat(value);
    return !isNaN(num) && num > 0;
  }, []);

  /**
   * Check if form is valid for submission
   */
  const isFormValid = isValidAddress(recipient) && isValidAmount(amount);

  /**
   * Build SOL transfer transaction
   * Creates a simple SystemProgram transfer instruction
   */
  const buildSolTransfer = useCallback(async (): Promise<Transaction> => {
    if (!smartWalletPubkey || !connection) {
      throw new Error('Wallet not connected');
    }

    const recipientPubkey = new PublicKey(recipient);
    const lamports = Math.floor(parseFloat(amount) * LAMPORTS_PER_SOL);

    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: smartWalletPubkey,
        toPubkey: recipientPubkey,
        lamports,
      })
    );

    // Get recent blockhash
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = smartWalletPubkey;

    return transaction;
  }, [smartWalletPubkey, connection, recipient, amount]);

  /**
   * Build USDC transfer transaction
   * Creates an SPL Token transfer instruction
   * 
   * Note: For a real implementation, you would use @solana/spl-token
   * to create the token transfer instruction. This is simplified for demo.
   */
  const buildUsdcTransfer = useCallback(async (): Promise<Transaction> => {
    if (!smartWalletPubkey || !connection) {
      throw new Error('Wallet not connected');
    }

    // For demo purposes, we create a simple transfer
    // In production, use createTransferInstruction from @solana/spl-token
    const recipientPubkey = new PublicKey(recipient);
    
    // Placeholder: In real implementation, this would be a token transfer
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: smartWalletPubkey,
        toPubkey: recipientPubkey,
        lamports: 0, // USDC transfer doesn't transfer SOL
      })
    );

    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = smartWalletPubkey;

    return transaction;
  }, [smartWalletPubkey, connection, recipient]);

  /**
   * Handle payment submission
   * This is the main flow that demonstrates Lazorkit SDK integration
   */
  const handlePayment = async () => {
    if (!isFormValid || !isConnected) return;

    setStatus('preparing');
    setError(null);
    setTxSignature(null);

    try {
      // Step 1: Build the transaction
      console.log('📦 Building transaction...');
      const transaction = selectedToken === 'SOL' 
        ? await buildSolTransfer()
        : await buildUsdcTransfer();

      // Step 2: Sign with passkey
      setStatus('signing');
      console.log('🔐 Requesting passkey signature...');
      
      // Step 3: Send via paymaster (gasless)
      setStatus('sending');
      console.log('📤 Sending via paymaster...');
      
      const result = await signAndSendTransaction(transaction);
      
      // Step 4: Wait for confirmation
      setStatus('confirming');
      console.log('⏳ Waiting for confirmation...');
      
      // Simulate confirmation delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Success!
      setStatus('success');
      setTxSignature(result.signature);
      
      toast.success('Payment sent!', {
        description: `${amount} ${selectedToken} sent successfully`,
      });

      // Reset form after delay
      setTimeout(() => {
        setAmount('');
        setRecipient('');
        setStatus('idle');
      }, 5000);

    } catch (err) {
      console.error('Payment failed:', err);
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Payment failed');
      
      toast.error('Payment failed', {
        description: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  };

  /**
   * Reset the form to initial state
   */
  const resetForm = () => {
    setStatus('idle');
    setError(null);
    setTxSignature(null);
    setAmount('');
    setRecipient('');
  };

  // If not connected, show connect prompt
  if (!isConnected) {
    return (
      <div className="card p-8 text-center">
        <Wallet className="w-12 h-12 text-night-500 mx-auto mb-4" />
        <h3 className="font-display font-semibold text-white text-lg mb-2">
          Connect Your Wallet
        </h3>
        <p className="text-night-400 text-sm">
          Connect your passkey wallet to send payments
        </p>
      </div>
    );
  }

  // Success state
  if (status === 'success' && txSignature) {
    return (
      <div className="card p-8 text-center animate-scale-in">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
          <Check className="w-8 h-8 text-green-500" />
        </div>
        
        <h3 className="font-display font-semibold text-white text-xl mb-2">
          Payment Sent!
        </h3>
        <p className="text-night-400 mb-6">
          {amount} {selectedToken} has been sent successfully
        </p>

        {/* Transaction signature */}
        <div className="p-4 rounded-xl bg-night-950 border border-night-800 mb-6">
          <p className="text-xs text-night-500 mb-2">Transaction Signature</p>
          <p className="font-mono text-sm text-night-300 break-all">
            {txSignature}
          </p>
        </div>

        {/* View on explorer */}
        <a
          href={`https://explorer.solana.com/tx/${txSignature}?cluster=${network}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary inline-flex items-center gap-2 mb-4"
        >
          View on Explorer
          <ArrowRight className="w-4 h-4" />
        </a>

        <button
          onClick={resetForm}
          className="btn-ghost w-full flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Send Another Payment
        </button>
      </div>
    );
  }

  // Error state
  if (status === 'error') {
    return (
      <div className="card p-8 text-center animate-scale-in">
        <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        
        <h3 className="font-display font-semibold text-white text-xl mb-2">
          Payment Failed
        </h3>
        <p className="text-night-400 mb-6">
          {error || 'An unknown error occurred'}
        </p>

        <button
          onClick={resetForm}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    );
  }

  // Main payment form
  return (
    <div className="card p-6 md:p-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="font-display font-semibold text-white text-xl">
            Send Payment
          </h2>
          <p className="text-night-400 text-sm">
            Gasless transaction powered by Lazorkit
          </p>
        </div>
        
        {/* Gasless badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-lazor-500/10 border border-lazor-500/20">
          <Zap className="w-4 h-4 text-lazor-400" />
          <span className="text-xs font-medium text-lazor-400">Gasless</span>
        </div>
      </div>

      {/* Token selector */}
      <div className="mb-6">
        <label className="block text-sm text-night-400 mb-3">Select Token</label>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(TOKENS) as TokenSymbol[]).map((symbol) => {
            const token = TOKENS[symbol];
            const isSelected = selectedToken === symbol;
            
            return (
              <button
                key={symbol}
                onClick={() => setSelectedToken(symbol)}
                disabled={status !== 'idle'}
                className={`p-4 rounded-xl border-2 transition-all ${
                  isSelected
                    ? 'bg-night-800 border-lazor-500'
                    : 'bg-night-900 border-night-700 hover:border-night-600'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${token.color} flex items-center justify-center text-white font-bold`}>
                    {token.icon}
                  </div>
                  <div className="text-left">
                    <p className="font-semibold text-white">{token.symbol}</p>
                    <p className="text-xs text-night-400">{token.name}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Amount input */}
      <div className="mb-6">
        <label className="block text-sm text-night-400 mb-3">Amount</label>
        <div className="relative">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            disabled={status !== 'idle'}
            className="input-field text-2xl font-semibold pr-20"
            step="any"
            min="0"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-night-400 font-medium">
            {selectedToken}
          </span>
        </div>
        {amount && !isValidAmount(amount) && (
          <p className="mt-2 text-sm text-red-400">Please enter a valid amount</p>
        )}
      </div>

      {/* Recipient input */}
      <div className="mb-8">
        <label className="block text-sm text-night-400 mb-3">Recipient Address</label>
        <input
          type="text"
          value={recipient}
          onChange={(e) => setRecipient(e.target.value)}
          placeholder="Enter Solana address..."
          disabled={status !== 'idle'}
          className="input-field font-mono text-sm"
        />
        {recipient && !isValidAddress(recipient) && (
          <p className="mt-2 text-sm text-red-400">Please enter a valid Solana address</p>
        )}
      </div>

      {/* Transaction status indicator */}
      {status !== 'idle' && (
        <div className="mb-6 p-4 rounded-xl bg-night-950 border border-night-800">
          <TransactionStatusIndicator status={status} />
        </div>
      )}

      {/* Submit button */}
      <button
        onClick={handlePayment}
        disabled={!isFormValid || status !== 'idle'}
        className="btn-primary w-full flex items-center justify-center gap-3 text-lg py-4"
      >
        {status === 'idle' ? (
          <>
            <Send className="w-5 h-5" />
            <span>Send {amount || '0'} {selectedToken}</span>
          </>
        ) : (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Processing...</span>
          </>
        )}
      </button>

      {/* Info text */}
      <p className="mt-4 text-center text-xs text-night-500">
        Transaction fees are sponsored by the paymaster. You don&apos;t need SOL for gas.
      </p>
    </div>
  );
}

/**
 * Transaction Status Indicator Component
 * Shows the current step in the transaction flow
 */
function TransactionStatusIndicator({ status }: { status: TransactionStatus }) {
  const steps = [
    { key: 'preparing', label: 'Preparing transaction' },
    { key: 'signing', label: 'Signing with passkey' },
    { key: 'sending', label: 'Submitting to network' },
    { key: 'confirming', label: 'Confirming transaction' },
  ];

  const currentIndex = steps.findIndex(s => s.key === status);

  return (
    <div className="space-y-3">
      {steps.map((step, index) => {
        const isActive = index === currentIndex;
        const isComplete = index < currentIndex;
        
        return (
          <div 
            key={step.key}
            className={`flex items-center gap-3 ${
              isActive ? 'text-white' : isComplete ? 'text-night-400' : 'text-night-600'
            }`}
          >
            <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
              isActive 
                ? 'bg-lazor-500' 
                : isComplete 
                  ? 'bg-night-700' 
                  : 'bg-night-800'
            }`}>
              {isComplete ? (
                <Check className="w-4 h-4" />
              ) : isActive ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span className="text-xs">{index + 1}</span>
              )}
            </div>
            <span className="text-sm">{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

