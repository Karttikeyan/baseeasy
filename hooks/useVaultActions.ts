import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { VAULT_FACTORY_ABI, REWARDS_MODULE_ABI, ERC20_ABI } from '../contracts/abis';
import { getContractAddresses } from '../contracts/addresses';
import { useChainId } from 'wagmi';
import { parseEther } from 'viem';

// Hook para crear un vault
export function useCreateVault() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const createVault = async (
    tokenAddress: `0x${string}`,
    apr: number,
    bronzeTier: string,
    silverTier: string,
    goldTier: string
  ) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'createVault',
      args: [
        tokenAddress,
        BigInt(apr),
        BigInt(bronzeTier),
        BigInt(silverTier),
        BigInt(goldTier),
      ],
      value: parseEther('0.005'), // Creation fee
      gas: 15000000n,
    });
  };

  return {
    createVault,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para aprobar tokens (necesario antes de stake)
export function useApproveToken() {
  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const approve = async (
    tokenAddress: `0x${string}`,
    spenderAddress: `0x${string}`,
    amount: bigint
  ) => {
    writeContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [spenderAddress, amount],
    });
  };

  return {
    approve,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para stake tokens
export function useStake() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const stake = async (vaultAddress: `0x${string}`, amount: bigint) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'stake',
      args: [vaultAddress, amount],
    });
  };

  return {
    stake,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para unstake tokens
export function useUnstake() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const unstake = async (vaultAddress: `0x${string}`, amount: bigint) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'unstake',
      args: [vaultAddress, amount],
    });
  };

  return {
    unstake,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para claim rewards
export function useClaimRewards() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const claimRewards = async (vaultAddress: `0x${string}`) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'claimRewards',
      args: [vaultAddress],
    });
  };

  return {
    claimRewards,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para fund rewards pool
export function useFundRewards() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const fundRewards = async (vaultAddress: `0x${string}`, amount: bigint) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'fundRewardsPool',
      args: [vaultAddress, amount],
    });
  };

  return {
    fundRewards,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para withdraw rewards pool (NEW)
export function useWithdrawRewards() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const withdrawRewards = async (vaultAddress: `0x${string}`, amount: bigint) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'withdrawRewardsPool',
      args: [vaultAddress, amount],
    });
  };

  return {
    withdrawRewards,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

// Hook para update APR
export function useUpdateAPR() {
  const chainId = useChainId();
  const addresses = getContractAddresses(chainId);

  const { data: hash, writeContract, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const updateAPR = async (vaultAddress: `0x${string}`, newApr: number) => {
    writeContract({
      address: addresses.vaultFactory as `0x${string}`,
      abi: VAULT_FACTORY_ABI,
      functionName: 'updateAPR',
      args: [vaultAddress, BigInt(newApr)],
    });
  };

  return {
    updateAPR,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}
