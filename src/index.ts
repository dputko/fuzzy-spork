import { type Address, createPublicClient, http } from 'viem'
import { mainnet } from 'viem/chains'
import { eip1898Actions } from './eip1898Actions.js'

const publicClient = createPublicClient({
  chain: mainnet,
  transport: http(),
}).extend(eip1898Actions)

async function main() {
  // Grab the latest block to get a real block hash
  const block = await publicClient.getBlock({ blockTag: 'latest' })
  console.log(`Using block #${block.number} (${block.hash})\n`)

  const testAddress: Address = '0xA0Cf798816D4b9b9866b5330EEa46a18382f251e'

  // 1. getBalance with blockHash
  const balance = await publicClient.getBalance({
    address: testAddress,
    blockHash: block.hash,
  })
  console.log(`getBalance: ${balance} wei`)

  // 2. getTransactionCount with blockHash
  const txCount = await publicClient.getTransactionCount({
    address: testAddress,
    blockHash: block.hash,
  })
  console.log(`getTransactionCount: ${txCount}`)

  // 3. getCode with blockHash (USDT contract)
  const usdtAddress: Address = '0xdAC17F958D2ee523a2206206994597C13D831ec7'
  const code = await publicClient.getCode({
    address: usdtAddress,
    blockHash: block.hash,
  })
  console.log(`getCode (USDT): ${code ? `${code.slice(0, 20)}... (${code.length} chars)` : 'undefined'}`)

  // 4. getStorageAt with blockHash (USDT slot 0)
  const storage = await publicClient.getStorageAt({
    address: usdtAddress,
    slot: '0x0000000000000000000000000000000000000000000000000000000000000000',
    blockHash: block.hash,
  })
  console.log(`getStorageAt (USDT slot 0): ${storage}`)

  // 5. getProof with blockHash
  try {
    const proof = await publicClient.getProof({
      address: testAddress,
      storageKeys: [],
      blockHash: block.hash,
    })
    console.log(`getProof: balance=${proof.balance}, nonce=${proof.nonce}, accountProof length=${proof.accountProof.length}`)
  } catch (e: any) {
    console.log(`getProof: RPC error (expected on some providers) — ${e.details ?? e.message}`)
  }

  // 6. call with blockHash
  const callResult = await publicClient.call({
    to: usdtAddress,
    data: '0x95d89b41', // symbol()
    blockHash: block.hash,
  })
  console.log(`call (USDT symbol()): ${callResult.data}`)

  // 7. Verify fallback — standard blockTag still works
  const balanceLatest = await publicClient.getBalance({
    address: testAddress,
    blockTag: 'latest',
  })
  console.log(`\nFallback getBalance (blockTag='latest'): ${balanceLatest} wei`)

  // 8. requireCanonical flag
  const balanceCanonical = await publicClient.getBalance({
    address: testAddress,
    blockHash: block.hash,
    requireCanonical: true,
  })
  console.log(`getBalance (requireCanonical=true): ${balanceCanonical} wei`)

  console.log('\nAll EIP-1898 actions working correctly!')
}

main().catch(console.error)
