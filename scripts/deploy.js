const hre = require("hardhat");

async function main() {
    console.log("Deploying X402PaymentProcessor to Monad Testnet...");

    // USDC address on Monad testnet (update this with actual address)
    const USDC_ADDRESS = process.env.USDC_ADDRESS || "0x0000000000000000000000000000000000000000";

    if (USDC_ADDRESS === "0x0000000000000000000000000000000000000000") {
        console.error("ERROR: Please set USDC_ADDRESS in your .env file");
        process.exit(1);
    }

    // Get deployer account
    const [deployer] = await hre.ethers.getSigners();
    console.log("Deploying with account:", deployer.address);

    // Get relayer address (can be same as deployer initially)
    const RELAYER_ADDRESS = process.env.RELAYER_ADDRESS || deployer.address;
    console.log("Relayer address:", RELAYER_ADDRESS);

    // Deploy X402PaymentProcessor
    const X402PaymentProcessor = await hre.ethers.getContractFactory("X402PaymentProcessor");
    const processor = await X402PaymentProcessor.deploy(USDC_ADDRESS, RELAYER_ADDRESS);

    await processor.waitForDeployment();
    const processorAddress = await processor.getAddress();

    console.log("\n✅ Deployment Complete!");
    console.log("=".repeat(50));
    console.log("X402PaymentProcessor deployed to:", processorAddress);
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
