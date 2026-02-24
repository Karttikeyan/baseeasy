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
      vaultFactory: '0x3e069622837ebDB339E5b07Ac2B7042a9aa25C36',
      rewardsModule: '0x0000000000000000000000000000000000000000',
    },
  };
  
  return addresses[chainId] || addresses[8453];
};
