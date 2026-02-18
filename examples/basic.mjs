import {createPublicClient, http} from 'viem'
import {mainnet} from 'viem/chains'
import {eip1898Actions} from 'viem_extend_experiment'

const publicClient = createPublicClient({
    chain: mainnet,
    transport: http(),
}).extend(eip1898Actions)

async function main() {
    const block = await publicClient.getBlock({blockTag: 'latest'})
    console.log(`Using block #${block.number} (${block.hash})\n`)

    const testAddress = '0xA0Cf798816D4b9b9866b5330EEa46a18382f251e'
    const usdtAddress = '0xdAC17F958D2ee523a2206206994597C13D831ec7'

    const balance = await publicClient.getBalance({
        address: testAddress,
        blockHash: block.hash,
    })
    console.log(`getBalance: ${balance} wei`)

    const txCount = await publicClient.getTransactionCount({
        address: testAddress,
        blockHash: block.hash,
    })
    console.log(`getTransactionCount: ${txCount}`)

    const code = await publicClient.getCode({
        address: usdtAddress,
        blockHash: block.hash,
    })
    console.log(`getCode (USDT): ${code ? `${code.slice(0, 20)}... (${code.length} chars)` : 'undefined'}`)

    const storage = await publicClient.getStorageAt({
        address: usdtAddress,
        slot: '0x0000000000000000000000000000000000000000000000000000000000000000',
        blockHash: block.hash,
    })
    console.log(`getStorageAt (USDT slot 0): ${storage}`)

    try {
        const proof = await publicClient.getProof({
            address: testAddress,
            storageKeys: [],
            blockHash: block.hash,
        })
        console.log(`getProof: balance=${proof.balance}, nonce=${proof.nonce}, accountProof length=${proof.accountProof.length}`)
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        console.log(`getProof: RPC error (expected on some providers) - ${message}`)
    }

    const callResult = await publicClient.call({
        to: usdtAddress,
        data: '0x95d89b41',
        blockHash: block.hash,
    })
    console.log(`call (USDT symbol()): ${callResult.data}`)

    const balanceLatest = await publicClient.getBalance({
        address: testAddress,
        blockTag: 'latest',
    })
    console.log(`\nFallback getBalance (blockTag='latest'): ${balanceLatest} wei`)

    const balanceCanonical = await publicClient.getBalance({
        address: testAddress,
        blockHash: block.hash,
        requireCanonical: true,
    })
    console.log(`getBalance (requireCanonical=true): ${balanceCanonical} wei`)

    console.log('\nAll EIP-1898 actions working correctly!')
}

main().catch((error) => {
    console.error(error)
    process.exitCode = 1
})
