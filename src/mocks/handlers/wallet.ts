import { http, HttpResponse } from 'msw'
import { Keypair, VersionedTransaction } from '@solana/web3.js'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// Stable fake blockhash used when building the fixture transaction
export const MOCK_BLOCKHASH = 'GmTBoKNhgHFDSYLqBhSZj5G7ZpDquvCQJEH6hQhLYNjt'

// Fixed server keypair (seed=1) — represents the Kalshi subwallet server key
// Never use deterministic seeds in production. Test-only.
export const MOCK_SERVER_KEYPAIR = Keypair.fromSeed(new Uint8Array(32).fill(1))

// Fixed user keypair (seed=2) — represents the connected Phantom wallet in tests
export const MOCK_USER_KEYPAIR = Keypair.fromSeed(new Uint8Array(32).fill(2))

export const MOCK_DEPOSIT_TX_HASH =
  '5Ht9dCYMZy4sDEct7BqdUEa6TE7QNfALDTcNFFR4d12WJbVpsDc5F1B6Ko1TEiq66t95yzTeyNJLUXG9ytf8XpkE'

// Pre-built unsigned VersionedTransaction fixture.
// Generated via: Keypair(seed=1) as server, Keypair(seed=2) as user (fee payer),
// SystemProgram.transfer server→user 100_000 lamports, blockhash=MOCK_BLOCKHASH.
// Built outside of jsdom to avoid @solana/buffer-layout Uint8Array mismatch.
// To regenerate: node --input-type=module -e "
//   import { Keypair, VersionedTransaction, TransactionMessage, SystemProgram } from '@solana/web3.js';
//   const s = Keypair.fromSeed(new Uint8Array(32).fill(1));
//   const u = Keypair.fromSeed(new Uint8Array(32).fill(2));
//   const msg = new TransactionMessage({ payerKey: u.publicKey,
//     recentBlockhash: 'GmTBoKNhgHFDSYLqBhSZj5G7ZpDquvCQJEH6hQhLYNjt',
//     instructions: [SystemProgram.transfer({ fromPubkey: s.publicKey, toPubkey: u.publicKey, lamports: 100000 })]
//   }).compileToV0Message();
//   console.log(Buffer.from(new VersionedTransaction(msg).serialize()).toString('base64'));"
const UNSIGNED_TX_FIXTURE =
  'AgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAIAAQOBOXcOqH0XX1ajVGbDTH7My42KkbTuN6Jd9g9bj8mzlIqI4910CfGV/VLbLTy6XXLKZwm/HZQSG/N0iAG0D29cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADqQnfi2LaC/BapzrCm8FoQxAkKG/mNKCJR/+H/x+4GcwECAgEADAIAAACghgEAAAAAAAA='

/**
 * Returns the pre-built unsigned VersionedTransaction fixture as base64.
 * The backend MUST NOT sign this before returning it — Phantom must sign first.
 * Used by the build-tx MSW handler and directly in signing-order protocol tests.
 */
export function buildUnsignedWithdrawTx(
  _userPublicKey?: string,
  _lamports?: number
): string {
  return UNSIGNED_TX_FIXTURE
}

export const walletHandlers = [
  // POST /account/external-deposit — deposit notification from frontend
  http.post(`${BASE_URL}/account/external-deposit`, async ({ request }) => {
    const body = await request.json() as {
      chain: string
      amount: string
      txHash: string
      fromAddress: string
      currency?: string
    }
    return HttpResponse.json({
      id: `dep-${Date.now()}`,
      chain: body.chain,
      amount: body.amount,
      txHash: body.txHash || MOCK_DEPOSIT_TX_HASH,
      status: 'confirmed',
      confirmedAt: new Date().toISOString(),
    })
  }),

  // POST /account/withdraw/build-tx — returns an UNSIGNED VersionedTransaction
  // The backend MUST NOT partialSign here. Phantom signs first; backend signs
  // in the /account/withdraw endpoint after receiving the user-signed transaction.
  http.post(`${BASE_URL}/account/withdraw/build-tx`, async ({ request }) => {
    const body = await request.json() as {
      venue: string
      chain: string
      amount: string
      destination: string
      userPublicKey: string
    }

    const unsignedTx = buildUnsignedWithdrawTx(body.userPublicKey)

    return HttpResponse.json({
      transaction: unsignedTx,
      blockhash: MOCK_BLOCKHASH,
      feeLamports: 5000,
      needsAtaCreation: false,
    })
  }),

  // POST /account/withdraw — receives the user-signed transaction, backend
  // adds its partialSign, broadcasts, and returns the tx hash.
  http.post(`${BASE_URL}/account/withdraw`, async ({ request }) => {
    const body = await request.json() as {
      venue: string
      chain: string
      amount: string
      destination: string
      signedTransaction?: string
    }

    if (body.venue === 'kalshi' && !body.signedTransaction) {
      return HttpResponse.json(
        { message: 'signedTransaction is required for Kalshi withdrawals' },
        { status: 400 }
      )
    }

    return HttpResponse.json({
      txHash: MOCK_DEPOSIT_TX_HASH,
      status: 'confirming',
      transactionId: `txn-${Date.now()}`,
      amount: body.amount,
      destination: body.destination,
    })
  }),

  // GET /account/transactions — transaction history for confirmation polling
  http.get(`${BASE_URL}/account/transactions`, () => {
    return HttpResponse.json({
      transactions: [
        {
          id: 'txn-001',
          txHash: MOCK_DEPOSIT_TX_HASH,
          type: 'deposit',
          status: 'confirmed',
          amount: '100.00',
          chain: 'solana',
          createdAt: new Date().toISOString(),
          confirmedAt: new Date().toISOString(),
        },
      ],
    })
  }),
]
