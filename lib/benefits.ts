export interface Benefit {
  description: string;
  link?: string;
}

export interface VaultBenefits {
  bronze: Benefit[];
  silver: Benefit[];
  gold: Benefit[];
}

const STORAGE_PREFIX = 'vault_benefits_';

export function saveBenefits(vaultAddress: string, benefits: VaultBenefits): void {
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${vaultAddress.toLowerCase()}`,
      JSON.stringify(benefits)
    );
  } catch (err) {
    console.error('Error saving benefits:', err);
  }
}

export function loadBenefits(vaultAddress: string): VaultBenefits | null {
  try {
    const stored = localStorage.getItem(
      `${STORAGE_PREFIX}${vaultAddress.toLowerCase()}`
    );
    return stored ? JSON.parse(stored) : null;
  } catch (err) {
    console.error('Error loading benefits:', err);
    return null;
  }
}

export function getBenefitsByTier(
  benefits: VaultBenefits | null,
  tier: number
): Benefit[] {
  if (!benefits) return [];
  
  switch (tier) {
    case 3: // Gold - todos
      return [...benefits.bronze, ...benefits.silver, ...benefits.gold];
    case 2: // Silver - bronze + silver
      return [...benefits.bronze, ...benefits.silver];
    case 1: // Bronze - solo bronze
      return benefits.bronze;
    default:
      return [];
  }
}
