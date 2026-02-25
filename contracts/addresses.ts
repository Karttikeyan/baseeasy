export interface ContractAddresses {
  vaultFactory: string;
  rewardsModule: string;
}

export const getContractAddresses = (chainId: number): ContractAddresses => {
  const addresses: { [key: number]: ContractAddresses } = {
    // Base Sepolia (testnet)
    84532: {
      vaultFactory: '0x28694791CE3f231dE2F772D6d6b174009596351e',
      rewardsModule: '0x98986ff5cf12570fd47eb38059948829a3d83429',
    },
    // Base Mainnet
    8453: {
      vaultFactory: '0x5d4aAE1184fb8DDd757df7E3Edd06d05792cb382',
      rewardsModule: '0x0000000000000000000000000000000000000000'  // Not needed - integrated in VaultFactory,
    },
  };
  
  return addresses[chainId] || addresses[8453];
};
