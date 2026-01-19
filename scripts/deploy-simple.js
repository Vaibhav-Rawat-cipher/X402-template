const hre = require("hardhat");

async function main() {
    console.log("Deploying SimpleX402Processor to Monad Testnet...");

    // USDC address on Monad testnet
    const USDC_ADDRESS = process.env.USDC_ADDRESS || "0x534b2f3A21130d7a60830c2Df862319e593943A3";

    // Get deployer account
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying with account:", deployer.address);

    // Get relayer address (same as deployer for simplicity)
    const RELAYER_ADDRESS = process.env.RELAYER_ADDRESS || deployer.address;
    console.log("Relayer address:", RELAYER_ADDRESS);

    // Deploy SimpleX402Processor
    const SimpleX402Processor = await hre.ethers.getContractFactory("SimpleX402Processor");
    const processor = await SimpleX402Processor.deploy(USDC_ADDRESS, RELAYER_ADDRESS);

    await processor.waitForDeployment();
    const processorAddress = await processor.getAddress();

    console.log("\n✅ Deployment Complete!");
    console.log("=".repeat(50));
    console.log("SimpleX402Processor deployed to:", processorAddress);
    console.log("USDC Address:", USDC_ADDRESS);
    console.log("Relayer Address:", RELAYER_ADDRESS);
    console.log("=".repeat(50));

    console.log("\n📝 Update your .env file with:");
    console.log(`X402_PROCESSOR_ADDRESS=${processorAddress}`);
    console.log(`NEXT_PUBLIC_X402_PROCESSOR_ADDRESS=${processorAddress}`);

    // Wait for block confirmations
    console.log("\nWaiting for block confirmations...");
    await processor.deploymentTransaction().wait(5);

    console.log("\n✅ Contract verified on blockchain!");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
