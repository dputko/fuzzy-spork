import {
    type Client,
    type Transport,
    type Chain,
    type Hex,
    numberToHex,
    hexToNumber,
    formatTransactionRequest, GetBalanceReturnType, GetCodeReturnType, GetStorageAtReturnType,
    GetTransactionCountReturnType, GetProofReturnType,
} from 'viem'
import {
    type GetBalanceParameters,
    type GetCodeParameters,
    type GetStorageAtParameters,
    type GetTransactionCountParameters,
    type GetProofParameters,
    type CallParameters,
    type CallReturnType,
    getBalance,
    getCode,
    getStorageAt,
    getTransactionCount,
    getProof,
    call,
} from 'viem/actions'

// ---------------------------------------------------------------------------
// Shared helper: converts our extended params into the EIP-1898 block id
// ---------------------------------------------------------------------------

function formatBlockParameter(params: {
    blockHash?: `0x${string}`
    blockNumber?: bigint
    blockTag?: string
    requireCanonical?: boolean
}): string | { blockHash: `0x${string}`; requireCanonical?: boolean } {
    const {blockHash, blockNumber, blockTag, requireCanonical} = params

    if (requireCanonical !== undefined && !blockHash)
        throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

    if (blockHash)
        return requireCanonical !== undefined ? {blockHash, requireCanonical} : {blockHash}

    if (typeof blockNumber === 'bigint')
        return numberToHex(blockNumber)

    return blockTag ?? 'latest'
}

function hasBlockHash(params: { blockHash?: `0x${string}` }): params is { blockHash: `0x${string}` } {
    return typeof params.blockHash !== 'undefined';
}

// ---------------------------------------------------------------------------
// Extended parameter types – add blockHash / requireCanonical
// ---------------------------------------------------------------------------

type BlockHashOverride = {
    blockHash: `0x${string}`
    requireCanonical?: boolean
    blockNumber?: never
    blockTag?: never
}

type StandardBlockSelection = {
    blockHash?: never
    requireCanonical?: never
}

type Eip1898Parameters<T extends { blockNumber?: bigint | undefined; blockTag?: string | undefined }> =
    | (T & StandardBlockSelection)
    | (Omit<T, 'blockNumber' | 'blockTag'> & BlockHashOverride)

export type Eip1898GetBalanceParameters = Eip1898Parameters<GetBalanceParameters>
export type Eip1898GetCodeParameters = Eip1898Parameters<GetCodeParameters>
export type Eip1898GetStorageAtParameters = Eip1898Parameters<GetStorageAtParameters>
export type Eip1898GetTransactionCountParameters = Eip1898Parameters<GetTransactionCountParameters>
export type Eip1898GetProofParameters = Eip1898Parameters<GetProofParameters>
export type Eip1898CallParameters<chain extends Chain | undefined = Chain | undefined> = Eip1898Parameters<CallParameters<chain>>

// ---------------------------------------------------------------------------
// Proof formatter (not exported by viem, so we inline it)
// ---------------------------------------------------------------------------

function formatProof(proof: any) {
    return {
        ...proof,
        balance: proof.balance ? BigInt(proof.balance) : undefined,
        nonce: proof.nonce ? hexToNumber(proof.nonce) : undefined,
        storageProof: proof.storageProof
            ? proof.storageProof.map((sp: any) => ({
                ...sp,
                value: BigInt(sp.value),
            }))
            : undefined,
    }
}

// ---------------------------------------------------------------------------
// The decorator
// ---------------------------------------------------------------------------

export function eip1898Actions<
    transport extends Transport = Transport,
    chain extends Chain | undefined = Chain | undefined,
>(client: Client<transport, chain>) {
    return {
        // ---- getBalance -------------------------------------------------------
        async getBalance(params: Eip1898GetBalanceParameters): Promise<GetBalanceReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const balance = await client.request({
                    method: 'eth_getBalance',
                    params: [params.address, block],
                } as any)
                return BigInt(balance as string)
            }
            return getBalance(client, params as GetBalanceParameters)
        },

        // ---- getCode ----------------------------------------------------------
        async getCode(params: Eip1898GetCodeParameters): Promise<GetCodeReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const hex = await client.request({
                    method: 'eth_getCode',
                    params: [params.address, block],
                } as any)
                if ((hex as string) === '0x') return undefined
                return hex as Hex
            }
            return getCode(client, params as GetCodeParameters)
        },

        // ---- getStorageAt -----------------------------------------------------
        async getStorageAt(params: Eip1898GetStorageAtParameters): Promise<GetStorageAtReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const data = await client.request({
                    method: 'eth_getStorageAt',
                    params: [params.address, (params as any).slot, block],
                } as any)
                return data as Hex
            }
            return getStorageAt(client, params as GetStorageAtParameters)
        },

        // ---- getTransactionCount ----------------------------------------------
        async getTransactionCount(params: Eip1898GetTransactionCountParameters): Promise<GetTransactionCountReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const count = await client.request({
                    method: 'eth_getTransactionCount',
                    params: [params.address, block],
                } as any)
                return hexToNumber(count as `0x${string}`)
            }
            return getTransactionCount(client, params as GetTransactionCountParameters)
        },

        // ---- getProof ---------------------------------------------------------
        async getProof(params: Eip1898GetProofParameters): Promise<GetProofReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const proof = await client.request({
                    method: 'eth_getProof',
                    params: [params.address, (params as any).storageKeys, block],
                } as any)
                return formatProof(proof)
            }
            return getProof(client, params as GetProofParameters)
        },

        // ---- call -------------------------------------------------------------
        async call(params: Eip1898CallParameters<chain>): Promise<CallReturnType> {
            if ('requireCanonical' in params && params.requireCanonical !== undefined && !hasBlockHash(params))
                throw new Error('`requireCanonical` can only be provided when `blockHash` is set.')

            if ('blockHash' in params && hasBlockHash(params)) {
                const block = formatBlockParameter(params)
                const {blockHash: _, requireCanonical: __, ...rest} = params as any

                const chainFormat = client.chain?.formatters?.transactionRequest?.format
                const format = chainFormat || formatTransactionRequest
                const request = format(rest as any)

                const response = await client.request({
                    method: 'eth_call',
                    params: [request, block],
                } as any)
                if ((response as string) === '0x') return {data: undefined}
                return {data: response as Hex}
            }
            return call(client, params as CallParameters<chain>)
        },
    }
}
