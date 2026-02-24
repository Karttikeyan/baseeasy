const hre = require("hardhat");

async function main() {
  console.log("Deploying test token...");

  const TestToken = await hre.ethers.getContractFactory("TestToken");
  const token = await TestToken.deploy("Test Creator Token", "TCREATOR", hre.ethers.parseEther("1000000"));

  await token.waitForDeployment();
  const address = await token.getAddress();

  console.log("✅ Test Token deployed to:", address);
  console.log("Symbol: TCREATOR");
  console.log("Total Supply: 1,000,000 tokens");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
