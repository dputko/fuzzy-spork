import assert from 'node:assert/strict'
import test from 'node:test'

import { eip1898Actions } from '../dist/index.js'

const ADDRESS = '0x0000000000000000000000000000000000000001'
const TARGET = '0x0000000000000000000000000000000000000002'
const BLOCK_HASH = `0x${'1'.repeat(64)}`
const SLOT = `0x${'0'.repeat(64)}`

function createClient(handler, extras = {}) {
  return {
    request: handler,
    ...extras,
  }
}

test('getBalance uses EIP-1898 block object for blockHash', async () => {
  const calls = []
  const client = createClient(async (request) => {
    calls.push(request)
    return '0x0a'
  })

  const actions = eip1898Actions(client)
  const balance = await actions.getBalance({
    address: ADDRESS,
    blockHash: BLOCK_HASH,
    requireCanonical: true,
  })

  assert.equal(balance, 10n)
  assert.deepEqual(calls[0], {
    method: 'eth_getBalance',
    params: [ADDRESS, { blockHash: BLOCK_HASH, requireCanonical: true }],
  })
})

test('getBalance falls back to standard blockTag flow', async () => {
  const calls = []
  const client = createClient(async (request) => {
    calls.push(request)
    return '0x2a'
  })

  const actions = eip1898Actions(client)
  const balance = await actions.getBalance({
    address: ADDRESS,
    blockTag: 'latest',
  })

  assert.equal(balance, 42n)
  assert.equal(calls[0].method, 'eth_getBalance')
  assert.equal(calls[0].params[0], ADDRESS)
  assert.equal(calls[0].params[1], 'latest')
})

test('requireCanonical without blockHash throws', async () => {
  const client = createClient(async () => '0x0')
  const actions = eip1898Actions(client)

  await assert.rejects(
    () =>
      actions.getBalance({
        address: ADDRESS,
        requireCanonical: true,
      }),
    /requireCanonical/,
  )
})

test('getCode returns undefined for empty code', async () => {
  const client = createClient(async () => '0x')
  const actions = eip1898Actions(client)

  const code = await actions.getCode({
    address: TARGET,
    blockHash: BLOCK_HASH,
  })

  assert.equal(code, undefined)
})

test('getStorageAt forwards slot with EIP-1898 block reference', async () => {
  const calls = []
  const client = createClient(async (request) => {
    calls.push(request)
    return '0x1234'
  })
  const actions = eip1898Actions(client)

  const value = await actions.getStorageAt({
    address: TARGET,
    slot: SLOT,
    blockHash: BLOCK_HASH,
  })

  assert.equal(value, '0x1234')
  assert.deepEqual(calls[0], {
    method: 'eth_getStorageAt',
    params: [TARGET, SLOT, { blockHash: BLOCK_HASH }],
  })
})

test('getTransactionCount decodes hex result', async () => {
  const client = createClient(async () => '0x10')
  const actions = eip1898Actions(client)

  const count = await actions.getTransactionCount({
    address: ADDRESS,
    blockHash: BLOCK_HASH,
  })

  assert.equal(count, 16)
})

test('getProof normalizes balance/nonce/storageProof values', async () => {
  const client = createClient(async () => ({
    address: ADDRESS,
    accountProof: ['0xabc'],
    balance: '0x0f',
    codeHash: `0x${'2'.repeat(64)}`,
    nonce: '0x02',
    storageHash: `0x${'3'.repeat(64)}`,
    storageProof: [
      {
        key: SLOT,
        proof: ['0xdef'],
        value: '0x03',
      },
    ],
  }))
  const actions = eip1898Actions(client)

  const proof = await actions.getProof({
    address: ADDRESS,
    storageKeys: [SLOT],
    blockHash: BLOCK_HASH,
  })

  assert.equal(proof.balance, 15n)
  assert.equal(proof.nonce, 2)
  assert.equal(proof.storageProof?.[0]?.value, 3n)
})

test('call strips EIP-1898 fields and returns undefined data for 0x', async () => {
  const calls = []
  const client = createClient(async (request) => {
    calls.push(request)
    return '0x'
  })
  const actions = eip1898Actions(client)

  const result = await actions.call({
    to: TARGET,
    data: '0x1234',
    blockHash: BLOCK_HASH,
    requireCanonical: true,
  })

  assert.deepEqual(result, { data: undefined })
  assert.equal(calls[0].method, 'eth_call')
  assert.deepEqual(calls[0].params[1], { blockHash: BLOCK_HASH, requireCanonical: true })
  assert.equal(calls[0].params[0].to, TARGET)
  assert.equal(calls[0].params[0].data, '0x1234')
  assert.equal('blockHash' in calls[0].params[0], false)
  assert.equal('requireCanonical' in calls[0].params[0], false)
})
