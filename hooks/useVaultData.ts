import { useReadContract, useReadContracts } from 'wagmi';
import { VAULT_FACTORY_ABI, REWARDS_MODULE_ABI, ERC20_ABI } from '../contracts/abis';
import { getContractAddresses } from '../contracts/addresses';
import { useChainId } from 'wagmi';

// Hook para obtener info completa de un vault
export function useVaultInfo(vaultAddress: `0x${string}` | undefined) {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data, isLoading, error } = useReadContract({
    address: addresses.vaultFactory as `0x${string}`,
    abi: VAULT_FACTORY_ABI,
    functionName: 'getVaultInfo',
    args: vaultAddress ? [vaultAddress] : undefined,
    query: {
      enabled: !!vaultAddress,
    },
  });

  if (!data) {
    return {
      tokenAddress: undefined,
      creator: undefined,
      totalStaked: undefined,
      apr: undefined,
      bronzeTier: undefined,
      silverTier: undefined,
      goldTier: undefined,
      isLoading,
      error,
    };
  }

  return {
    tokenAddress: data[0],
    creator: data[1],
    totalStaked: data[2],
    apr: data[3],
    bronzeTier: data[4],
    silverTier: data[5],
    goldTier: data[6],
    isLoading,
    error,
  };
}

// Hook para obtener stake de un usuario específico
export function useUserStake(vaultAddress: `0x${string}` | undefined, userAddress: `0x${string}` | undefined) {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data, isLoading, error, refetch } = useReadContract({
    address: addresses.vaultFactory as `0x${string}`,
    abi: VAULT_FACTORY_ABI,
    functionName: 'getUserStake',
    args: vaultAddress && userAddress ? [vaultAddress, userAddress] : undefined,
    query: {
      enabled: !!vaultAddress && !!userAddress,
    },
  });

  if (!data) {
    return {
      stakedAmount: 0n,
      rewards: 0n,
      tier: 0n,
      isLoading,
      error,
      refetch,
    };
  }

  return {
    stakedAmount: data[0],
    rewards: data[1],
    tier: data[2],
    isLoading,
    error,
    refetch,
  };
}

// Hook para obtener número de stakers
export function useStakersCount(vaultAddress: `0x${string}` | undefined) {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data, isLoading, error } = useReadContract({
    address: addresses.vaultFactory as `0x${string}`,
    abi: VAULT_FACTORY_ABI,
    functionName: 'getStakersCount',
    args: vaultAddress ? [vaultAddress] : undefined,
    query: {
      enabled: !!vaultAddress,
    },
  });

  return {
    stakersCount: data || 0n,
    isLoading,
    error,
  };
}

// Hook para obtener rewards pool disponible
export function useRewardsPool(vaultAddress: `0x${string}` | undefined) {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data, isLoading, error } = useReadContract({
    address: addresses.rewardsModule as `0x${string}`,
    abi: REWARDS_MODULE_ABI,
    functionName: 'getRewardsPool',
    args: vaultAddress ? [vaultAddress] : undefined,
    query: {
      enabled: !!vaultAddress,
    },
  });

  return {
    rewardsPool: data || 0n,
    isLoading,
    error,
  };
}

// Hook para obtener vaults de un creador
export function useCreatorVaults(creatorAddress: `0x${string}` | undefined) {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data, isLoading, error } = useReadContract({
    address: addresses.vaultFactory as `0x${string}`,
    abi: VAULT_FACTORY_ABI,
    functionName: 'getCreatorVaults',
    args: creatorAddress ? [creatorAddress] : undefined,
    query: {
      enabled: !!creatorAddress,
    },
  });

  return {
    vaults: data || [],
    isLoading,
    error,
  };
}

// Hook para obtener info del token (símbolo, balance, etc)
export function useTokenInfo(tokenAddress: `0x${string}` | undefined, userAddress: `0x${string}` | undefined) {
  const { data } = useReadContracts({
    contracts: [
      {
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'symbol',
      },
      {
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'decimals',
      },
      {
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: 'balanceOf',
        args: userAddress ? [userAddress] : undefined,
      },
    ],
    query: {
      enabled: !!tokenAddress,
    },
  });

  if (!data) {
    return {
      symbol: undefined,
      decimals: undefined,
      balance: undefined,
    };
  }

  return {
    symbol: data[0].result as string | undefined,
    decimals: data[1].result as number | undefined,
    balance: data[2].result as bigint | undefined,
  };
}
