'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLazorkit } from '@/providers/LazorkitProvider';
import { 
  ArrowUpRight, 
  ArrowDownLeft, 
  ExternalLink, 
  Clock,
  Loader2,
  RefreshCw,
  Inbox
} from 'lucide-react';

/**
 * ============================================
 * TRANSACTION HISTORY COMPONENT
 * ============================================
 * 
 * Displays a list of recent transactions for the connected wallet.
 * 
 * Features:
 * - Fetches transaction history from Solana RPC
 * - Shows transaction type (sent/received)
 * - Links to block explorer
 * - Pull to refresh functionality
 * 
 * This component demonstrates how to:
 * - Use the Solana connection from Lazorkit context
 * - Parse and display transaction data
 * - Handle loading and empty states
 */

// Transaction type for display
interface DisplayTransaction {
  signature: string;
  type: 'sent' | 'received';
  amount: number;
  token: string;
  timestamp: number;
  status: 'confirmed' | 'finalized' | 'failed';
  counterparty: string;
}

export function TransactionHistory() {
  const { smartWalletPubkey, connection, network, isConnected } = useLazorkit();
  
  const [transactions, setTransactions] = useState<DisplayTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch transaction history from Solana RPC
   * 
   * In a production app, you would use a more comprehensive
   * indexer service for better historical data.
   */
  const fetchTransactions = useCallback(async () => {
    if (!smartWalletPubkey || !connection) return;

    setIsLoading(true);
    setError(null);

    try {
      console.log('📜 Fetching transaction history...');
      
      // Fetch recent transaction signatures
      const signatures = await connection.getSignaturesForAddress(
        smartWalletPubkey,
        { limit: 10 }
      );

      if (signatures.length === 0) {
        setTransactions([]);
        return;
      }

      // For demo purposes, we'll create mock transaction data
      // In production, you would parse the actual transaction data
      const mockTransactions: DisplayTransaction[] = signatures.map((sig, index) => ({
        signature: sig.signature,
        type: index % 2 === 0 ? 'sent' : 'received',
        amount: Math.random() * 10,
        token: Math.random() > 0.5 ? 'SOL' : 'USDC',
        timestamp: sig.blockTime || Date.now() / 1000 - index * 3600,
        status: sig.confirmationStatus as 'confirmed' | 'finalized',
        counterparty: `${sig.signature.slice(0, 4)}...${sig.signature.slice(-4)}`,
      }));

      setTransactions(mockTransactions);
      console.log(`✅ Fetched ${mockTransactions.length} transactions`);
      
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
      setError('Failed to load transaction history');
      
      // Set demo transactions for showcase
      setTransactions(getDemoTransactions());
    } finally {
      setIsLoading(false);
    }
  }, [smartWalletPubkey, connection]);

  // Fetch on mount and wallet change
  useEffect(() => {
    if (isConnected) {
      // Use demo data for showcase
      setTransactions(getDemoTransactions());
    }
  }, [isConnected]);

  /**
   * Format timestamp to relative time
   */
  const formatTime = (timestamp: number): string => {
    const now = Date.now() / 1000;
    const diff = now - timestamp;

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  /**
   * Format amount with appropriate decimals
   */
  const formatAmount = (amount: number, token: string): string => {
    const decimals = token === 'SOL' ? 4 : 2;
    return amount.toFixed(decimals);
  };

  // Not connected state
  if (!isConnected) {
    return (
      <div className="card p-8 text-center">
        <Clock className="w-12 h-12 text-night-500 mx-auto mb-4" />
        <h3 className="font-display font-semibold text-white text-lg mb-2">
          Transaction History
        </h3>
        <p className="text-night-400 text-sm">
          Connect your wallet to view transaction history
        </p>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="card p-8 text-center">
        <Loader2 className="w-12 h-12 text-lazor-500 mx-auto mb-4 animate-spin" />
        <p className="text-night-400">Loading transactions...</p>
      </div>
    );
  }

  // Empty state
  if (transactions.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Inbox className="w-12 h-12 text-night-500 mx-auto mb-4" />
        <h3 className="font-display font-semibold text-white text-lg mb-2">
          No Transactions Yet
        </h3>
        <p className="text-night-400 text-sm mb-6">
          Your transaction history will appear here
        </p>
        <button
          onClick={fetchTransactions}
          className="btn-secondary inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="p-6 border-b border-night-800 flex items-center justify-between">
        <div>
          <h2 className="font-display font-semibold text-white text-xl">
            Transaction History
          </h2>
          <p className="text-night-400 text-sm">
            Recent activity on {network}
          </p>
        </div>
        
        <button
          onClick={fetchTransactions}
          disabled={isLoading}
          className="btn-ghost flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-4 bg-red-500/10 border-b border-red-500/20">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Transaction list */}
      <div className="divide-y divide-night-800">
        {transactions.map((tx, index) => (
          <TransactionRow 
            key={tx.signature} 
            transaction={tx} 
            network={network}
            style={{ animationDelay: `${index * 50}ms` }}
          />
        ))}
      </div>

      {/* View all link */}
      <div className="p-4 border-t border-night-800 text-center">
        <a
          href={`https://explorer.solana.com/address/${smartWalletPubkey?.toBase58()}?cluster=${network}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-lazor-400 hover:text-lazor-300 transition-colors inline-flex items-center gap-1"
        >
          View all on Explorer
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}

/**
 * Individual transaction row component
 */
interface TransactionRowProps {
  transaction: DisplayTransaction;
  network: string;
  style?: React.CSSProperties;
}

function TransactionRow({ transaction, network, style }: TransactionRowProps) {
  const { signature, type, amount, token, timestamp, status } = transaction;
  
  const isSent = type === 'sent';
  
  // Format timestamp
  const formatTime = (ts: number): string => {
    const now = Date.now() / 1000;
    const diff = now - ts;

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    
    return new Date(ts * 1000).toLocaleDateString();
  };

  return (
    <div 
      className="p-4 hover:bg-night-800/50 transition-colors animate-slide-up"
      style={style}
    >
      <div className="flex items-center gap-4">
        {/* Icon */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          isSent 
            ? 'bg-red-500/10 text-red-400' 
            : 'bg-green-500/10 text-green-400'
        }`}>
          {isSent ? (
            <ArrowUpRight className="w-5 h-5" />
          ) : (
            <ArrowDownLeft className="w-5 h-5" />
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-white">
              {isSent ? 'Sent' : 'Received'}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              status === 'finalized'
                ? 'bg-green-500/10 text-green-400'
                : 'bg-yellow-500/10 text-yellow-400'
            }`}>
              {status}
            </span>
          </div>
          <p className="text-sm text-night-400 truncate">
            {signature.slice(0, 20)}...{signature.slice(-8)}
          </p>
        </div>

        {/* Amount and time */}
        <div className="text-right">
          <p className={`font-semibold ${isSent ? 'text-red-400' : 'text-green-400'}`}>
            {isSent ? '-' : '+'}{amount.toFixed(4)} {token}
          </p>
          <p className="text-xs text-night-500">
            {formatTime(timestamp)}
          </p>
        </div>

        {/* Explorer link */}
        <a
          href={`https://explorer.solana.com/tx/${signature}?cluster=${network}`}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-lg text-night-400 hover:text-white hover:bg-night-700 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}

/**
 * Generate demo transactions for showcase
 * These are used when no real transactions exist
 */
function getDemoTransactions(): DisplayTransaction[] {
  const now = Date.now() / 1000;
  
  return [
    {
      signature: '5xGV8f9Y2nMRZ3K7pQW1vT6uHjC4mN8bX0oE2aLsD9rF7hJ3kM6nP5qR8wS1tY4u',
      type: 'sent',
      amount: 2.5,
      token: 'SOL',
      timestamp: now - 1800, // 30 min ago
      status: 'finalized',
      counterparty: 'Demo...',
    },
    {
      signature: '3hK9m2xN4pL7qR8sT1uV6wX5yZ0aB2cD3eF4gH5iJ6kL7mN8oP9qR0sT1uV2wX3y',
      type: 'received',
      amount: 50.0,
      token: 'USDC',
      timestamp: now - 7200, // 2 hours ago
      status: 'finalized',
      counterparty: 'Demo...',
    },
    {
      signature: '7nP5qR8sT1uV2wX3yZ4aB5cD6eF7gH8iJ9kL0mN1oP2qR3sT4uV5wX6yZ7aB8cD',
      type: 'sent',
      amount: 0.1,
      token: 'SOL',
      timestamp: now - 14400, // 4 hours ago
      status: 'confirmed',
      counterparty: 'Demo...',
    },
    {
      signature: '9kL0mN1oP2qR3sT4uV5wX6yZ7aB8cD9eF0gH1iJ2kL3mN4oP5qR6sT7uV8wX9yZ',
      type: 'received',
      amount: 1.25,
      token: 'SOL',
      timestamp: now - 43200, // 12 hours ago
      status: 'finalized',
      counterparty: 'Demo...',
    },
    {
      signature: '2cD3eF4gH5iJ6kL7mN8oP9qR0sT1uV2wX3yZ4aB5cD6eF7gH8iJ9kL0mN1oP2qR',
      type: 'sent',
      amount: 100.0,
      token: 'USDC',
      timestamp: now - 86400, // 1 day ago
      status: 'finalized',
      counterparty: 'Demo...',
    },
  ];
}

