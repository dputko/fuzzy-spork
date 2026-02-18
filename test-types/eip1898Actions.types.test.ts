import { createPublicClient, http, type Address, type Hex } from 'viem'
import { mainnet } from 'viem/chains'

import {
  eip1898Actions,
  type Eip1898CallParameters,
  type Eip1898GetBalanceParameters,
  type Eip1898GetProofParameters,
} from '../src/index.js'

const ADDRESS = '0x0000000000000000000000000000000000000001' as Address
const BLOCK_HASH = `0x${'1'.repeat(64)}` as Hex

const byTag: Eip1898GetBalanceParameters = {
  address: ADDRESS,
  blockTag: 'latest',
}

const byHash: Eip1898GetBalanceParameters = {
  address: ADDRESS,
  blockHash: BLOCK_HASH,
  requireCanonical: true,
}

const proofByHash: Eip1898GetProofParameters = {
  address: ADDRESS,
  storageKeys: [],
  blockHash: BLOCK_HASH,
}

const callByHash: Eip1898CallParameters = {
  to: ADDRESS,
  data: '0x',
  blockHash: BLOCK_HASH,
}

const callByTag: Eip1898CallParameters = {
  to: ADDRESS,
  data: '0x',
  blockTag: 'latest',
}

// @ts-expect-error blockHash and blockTag cannot be mixed.
const invalidBalanceMix: Eip1898GetBalanceParameters = { address: ADDRESS, blockHash: BLOCK_HASH, blockTag: 'latest' }

// @ts-expect-error requireCanonical needs blockHash.
const invalidCanonical: Eip1898GetBalanceParameters = { address: ADDRESS, requireCanonical: true }

// @ts-expect-error blockHash and blockNumber cannot be mixed.
const invalidCallMix: Eip1898CallParameters = { to: ADDRESS, data: '0x', blockHash: BLOCK_HASH, blockNumber: 1n }

void byTag
void byHash
void proofByHash
void callByHash
void callByTag
void invalidBalanceMix
void invalidCanonical
void invalidCallMix

const client = createPublicClient({
  chain: mainnet,
  transport: http(),
}).extend(eip1898Actions)

void client.getBalance({
  address: ADDRESS,
  blockHash: BLOCK_HASH,
})
