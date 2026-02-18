# viem_extend_experiment

EIP-1898 action extensions for viem `PublicClient`.

## Installation

```bash
npm install viem_extend_experiment viem
```

`viem` is a peer dependency.

## Quick start

```ts
import { createPublicClient, http } from 'viem'
import { mainnet } from 'viem/chains'
import { eip1898Actions } from 'viem_extend_experiment'

const client = createPublicClient({
  chain: mainnet,
  transport: http(),
}).extend(eip1898Actions)

const block = await client.getBlock({ blockTag: 'latest' })

const balance = await client.getBalance({
  address: '0xA0Cf798816D4b9b9866b5330EEa46a18382f251e',
  blockHash: block.hash,
  requireCanonical: true,
})
```

## Supported actions

- `getBalance`
- `getCode`
- `getStorageAt`
- `getTransactionCount`
- `getProof`
- `call`

## EIP-1898 parameters

For each action above, you can use standard viem block selectors (`blockTag`, `blockNumber`) or EIP-1898 selectors:

- `blockHash`
- `requireCanonical` (allowed only with `blockHash`)

## Example

Run the end-to-end example:

```bash
RPC_URL=https://your-rpc-endpoint npm run example:basic
```

The example is located at `examples/basic.mjs`.

## Compatibility

- `viem` `^2.46.1`
- ESM package (`"type": "module"`)

## Notes

Some RPC providers can reject `eth_getProof` depending on plan/limits. This is provider behavior, not a library bug.
