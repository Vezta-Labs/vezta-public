// @vitest-environment node
//
// Must run in Node environment (not jsdom) because @solana/buffer-layout uses
// Buffer which must be a true Uint8Array subclass. jsdom's polyfilled Buffer
// fails the `instanceof Uint8Array` check inside buffer-layout's UInt.encode.
//
// MSW's Node server still intercepts all HTTP calls — no browser APIs needed.

/**
 * Deposit → Withdraw E2E Simulation
 *
 * Tests the full deposit and withdrawal flow without real money, real wallets,
 * or a live blockchain. Uses:
 *   - @solana/web3.js Keypair (seed-derived) as a fake "Phantom" wallet
 *   - MSW (already active via vitest.setup.ts) to mock all API calls
 *   - buildUnsignedWithdrawTx() to simulate correct backend behavior
 *
 * The signing order under test:
 *   CORRECT: backend returns unsigned tx → user (fake keypair) signs → backend partialSigns
 *   WRONG:   backend pre-signs tx → Phantom Lighthouse blocks the request
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { Keypair, VersionedTransaction } from '@solana/web3.js'
import {
  MOCK_BLOCKHASH,
  MOCK_SERVER_KEYPAIR,
  MOCK_USER_KEYPAIR,
  MOCK_DEPOSIT_TX_HASH,
  buildUnsignedWithdrawTx,
} from '@/src/mocks/handlers/wallet'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1'

// Fixed user keypair (seed=2) — same key used by the pre-built transaction fixture
// so signing works deterministically without dynamic transaction building.
let userKeypair: Keypair

beforeAll(() => {
  userKeypair = MOCK_USER_KEYPAIR
})

// ---------------------------------------------------------------------------
// 1. Signing order protocol
// ---------------------------------------------------------------------------

describe('Signing order protocol', () => {
  it('build-tx returns an unsigned transaction (no pre-existing signatures)', () => {
    const encoded = buildUnsignedWithdrawTx()
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(encoded, 'base64'))
    )

    const preSigned = tx.signatures.filter((s) => s.some((b) => b !== 0))
    expect(preSigned).toHaveLength(0)
  })

  it('detects wrong order: backend pre-signs before user', () => {
    const encoded = buildUnsignedWithdrawTx()
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(encoded, 'base64'))
    )

    // Simulate the wrong backend behavior — server signs before returning to user
    tx.sign([MOCK_SERVER_KEYPAIR])

    const preSigned = tx.signatures.filter((s) => s.some((b) => b !== 0))
    // Lighthouse would see this and block — the frontend guard should catch it
    expect(preSigned.length).toBeGreaterThan(0)
  })

  it('user signs the unsigned tx first, producing a valid partial signature', () => {
    const encoded = buildUnsignedWithdrawTx()
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(encoded, 'base64'))
    )

    // Simulate Phantom signing (user wallet signs first)
    tx.sign([userKeypair])

    const userSigSlot = tx.message.staticAccountKeys.findIndex(
      (k) => k.toBase58() === userKeypair.publicKey.toBase58()
    )
    expect(userSigSlot).toBeGreaterThanOrEqual(0)
    const userSig = tx.signatures[userSigSlot]
    expect(userSig.some((b) => b !== 0)).toBe(true)
  })

  it('backend can partialSign AFTER user signs without corrupting the tx', () => {
    const encoded = buildUnsignedWithdrawTx()
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(encoded, 'base64'))
    )

    // Step 1: user signs (correct order — Phantom first)
    tx.sign([userKeypair])
    const afterUserSign = Buffer.from(tx.serialize()).toString('base64')

    // Step 2: backend receives the signed tx and partialSigns with its key
    const txForBackend = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(afterUserSign, 'base64'))
    )
    txForBackend.sign([MOCK_SERVER_KEYPAIR])

    // Both parties have signed — transaction is fully signed
    const allSigned = txForBackend.signatures.every((s) => s.some((b) => b !== 0))
    expect(allSigned).toBe(true)
  })

  it('serialized tx survives round-trip through base64 encoding', () => {
    const encoded = buildUnsignedWithdrawTx()
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(encoded, 'base64'))
    )
    tx.sign([userKeypair])

    const serialized = Buffer.from(tx.serialize()).toString('base64')
    const restored = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(serialized, 'base64'))
    )

    // Public key still present after round-trip
    const userPubStr = userKeypair.publicKey.toBase58()
    const key = restored.message.staticAccountKeys.find(
      (k) => k.toBase58() === userPubStr
    )
    expect(key).toBeDefined()
    expect(key!.toBase58()).toBe(userPubStr)
  })
})

// ---------------------------------------------------------------------------
// 2. Deposit flow — API contract
// ---------------------------------------------------------------------------

describe('Deposit flow (Solana SPL — direct transfer)', () => {
  it('notifies backend with correct payload after signing', async () => {
    const res = await fetch(`${BASE_URL}/account/external-deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chain: 'solana',
        amount: '100.00',
        txHash: MOCK_DEPOSIT_TX_HASH,
        fromAddress: userKeypair.publicKey.toBase58(),
      }),
    })

    expect(res.ok).toBe(true)
    const data = await res.json() as { status: string; txHash: string }
    expect(data.status).toBe('confirmed')
    expect(data.txHash).toBe(MOCK_DEPOSIT_TX_HASH)
  })

  it('accepts SOL deposit with currency field', async () => {
    const res = await fetch(`${BASE_URL}/account/external-deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chain: 'solana',
        amount: '0.005',
        txHash: MOCK_DEPOSIT_TX_HASH,
        fromAddress: userKeypair.publicKey.toBase58(),
        currency: 'SOL',
      }),
    })

    expect(res.ok).toBe(true)
    const data = await res.json() as { status: string }
    expect(data.status).toBe('confirmed')
  })

  it('accepts EVM (Polygon) deposit notification', async () => {
    const res = await fetch(`${BASE_URL}/account/external-deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chain: 'polygon',
        amount: '250.00',
        txHash: '0xabc123def456789',
        fromAddress: '0x1234567890abcdef1234567890abcdef12345678',
      }),
    })

    expect(res.ok).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// 3. Withdrawal flow — API contract + signing
// ---------------------------------------------------------------------------

describe('Withdrawal flow (Kalshi/Solana)', () => {
  it('build-tx responds with an unsigned VersionedTransaction', async () => {
    const res = await fetch(`${BASE_URL}/account/withdraw/build-tx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        userPublicKey: userKeypair.publicKey.toBase58(),
      }),
    })

    expect(res.ok).toBe(true)
    const data = await res.json() as {
      transaction: string
      blockhash: string
      feeLamports: number
    }

    expect(data.blockhash).toBe(MOCK_BLOCKHASH)
    expect(data.feeLamports).toBeGreaterThan(0)
    expect(typeof data.transaction).toBe('string')

    // Critical: verify the returned transaction is UNSIGNED
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(data.transaction, 'base64'))
    )
    const preSigned = tx.signatures.filter((s) => s.some((b) => b !== 0))
    expect(preSigned).toHaveLength(0)
  })

  it('user signs the tx from build-tx before submitting', async () => {
    const buildRes = await fetch(`${BASE_URL}/account/withdraw/build-tx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        userPublicKey: userKeypair.publicKey.toBase58(),
      }),
    })
    const { transaction } = await buildRes.json() as { transaction: string }

    // Simulate Phantom signing (user wallet — fake keypair used here)
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(transaction, 'base64'))
    )
    tx.sign([userKeypair])

    const signedTx = Buffer.from(tx.serialize()).toString('base64')

    // Verify user has signed
    const userSigSlot = tx.message.staticAccountKeys.findIndex(
      (k) => k.toBase58() === userKeypair.publicKey.toBase58()
    )
    expect(tx.signatures[userSigSlot].some((b) => b !== 0)).toBe(true)

    // Submit signed transaction to withdraw endpoint
    const withdrawRes = await fetch(`${BASE_URL}/account/withdraw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        signedTransaction: signedTx,
      }),
    })

    expect(withdrawRes.ok).toBe(true)
    const result = await withdrawRes.json() as {
      txHash: string
      status: string
      transactionId: string
    }
    expect(result.status).toBe('confirming')
    expect(result.txHash).toBe(MOCK_DEPOSIT_TX_HASH)
    expect(result.transactionId).toBeTruthy()
  })

  it('withdraw endpoint rejects Kalshi request with no signedTransaction', async () => {
    const res = await fetch(`${BASE_URL}/account/withdraw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        // signedTransaction intentionally omitted
      }),
    })

    expect(res.status).toBe(400)
  })
})

// ---------------------------------------------------------------------------
// 4. End-to-end: deposit → balance update → withdraw
// ---------------------------------------------------------------------------

describe('End-to-end: deposit → withdraw simulation', () => {
  it('simulates the full cycle with correct signing order throughout', async () => {
    // --- Phase 1: Deposit ---
    // User signs an SPL transfer on-chain (simulated). Frontend notifies backend.
    const depositRes = await fetch(`${BASE_URL}/account/external-deposit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chain: 'solana',
        amount: '100.00',
        txHash: MOCK_DEPOSIT_TX_HASH,
        fromAddress: userKeypair.publicKey.toBase58(),
      }),
    })
    expect(depositRes.ok).toBe(true)
    const deposit = await depositRes.json() as { status: string }
    expect(deposit.status).toBe('confirmed')

    // --- Phase 2: Balance reflected (via sub-wallets endpoint) ---
    const walletsRes = await fetch(`${BASE_URL}/wallet/sub-wallets`)
    expect(walletsRes.ok).toBe(true)
    const wallets = await walletsRes.json() as {
      solana: { balance: { usdc: string } }
    }
    // Balance exists (mock returns a stable value)
    expect(Number(wallets.solana.balance.usdc)).toBeGreaterThan(0)

    // --- Phase 3: Withdraw — build unsigned tx ---
    const buildRes = await fetch(`${BASE_URL}/account/withdraw/build-tx`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        userPublicKey: userKeypair.publicKey.toBase58(),
      }),
    })
    expect(buildRes.ok).toBe(true)
    const { transaction } = await buildRes.json() as { transaction: string }

    // --- Phase 4: User (fake Phantom) signs FIRST ---
    const tx = VersionedTransaction.deserialize(
      Uint8Array.from(Buffer.from(transaction, 'base64'))
    )

    // Assert no backend pre-signature exists before user signs
    const preExisting = tx.signatures.filter((s) => s.some((b) => b !== 0))
    expect(preExisting).toHaveLength(0)

    tx.sign([userKeypair]) // Phantom signs first ✓
    const signedTx = Buffer.from(tx.serialize()).toString('base64')

    // --- Phase 5: Submit signed tx — backend partialSigns and broadcasts ---
    const withdrawRes = await fetch(`${BASE_URL}/account/withdraw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        venue: 'kalshi',
        chain: 'solana',
        amount: '50.00',
        destination: userKeypair.publicKey.toBase58(),
        signedTransaction: signedTx,
      }),
    })
    expect(withdrawRes.ok).toBe(true)
    const withdrawal = await withdrawRes.json() as {
      txHash: string
      status: string
    }

    expect(withdrawal.status).toBe('confirming')
    expect(withdrawal.txHash).toBeTruthy()
  })
})
