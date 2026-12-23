import { artifacts, deployScript } from "../rocketh/deploy.js";
import { parseEther, getContractAddress } from "viem";
import { fetchPriceFromUniswap } from "../scripts/fetchPriceFromUniswap.js";

/**
 * Deploys "RateController", "MyUSD", "DEX", "Oracle", "MyUSDStaking" and "MyUSDEngine" using the deployer account.
 *
 * On localhost, the deployer account is the one that comes with Hardhat, which is already funded.
 *
 * When deploying to live networks (e.g `yarn deploy --network sepolia`), the deployer account
 * should have sufficient balance to pay for the gas fees for contract creation.
 *
 * You can generate a random account with `yarn generate` or `yarn account:import` to import your
 * existing PK which will fill DEPLOYER_PRIVATE_KEY_ENCRYPTED in the .env file (used in hardhat.config.ts).
 * Run `yarn account` to check the deployer balance on every network.
 */
export default deployScript(
  async env => {
    const { deployer } = env.namedAccounts;

    const ethPrice = await fetchPriceFromUniswap();

    // Add the account that you want to be the owner of your contracts when deployment is complete
    const CONTRACT_OWNER = deployer; // Change this if you want to update the rates with a different account than the deployer

    // Get the deployer's current nonce
    const nonceHex = (await env.network.provider.request({
      method: "eth_getTransactionCount",
      params: [deployer, "pending"],
    })) as `0x${string}`;
    const deployerNonce = Number(BigInt(nonceHex));

    // Calculate future addresses based on nonce
    const futureStakingAddress = getContractAddress({
      from: deployer,
      nonce: BigInt(deployerNonce + 4), // +4 because it will be our fifth deployment (after MyUSD, DEX, Oracle, RateController)
    });

    const futureEngineAddress = getContractAddress({
      from: deployer,
      nonce: BigInt(deployerNonce + 5), // +5 because it will be our sixth deployment (after MyUSD, DEX, Oracle, Staking, RateController)
    });

    const rateController = await env.deploy("RateController", {
      account: deployer,
      artifact: artifacts.RateController,
      args: [futureEngineAddress, futureStakingAddress],
    });

    const stablecoin = await env.deploy("MyUSD", {
      account: deployer,
      artifact: artifacts.MyUSD,
      args: [futureEngineAddress, futureStakingAddress],
    });

    const DEX = await env.deploy("DEX", {
      account: deployer,
      artifact: artifacts.DEX,
      args: [stablecoin.address],
    });

    const oracle = await env.deploy("Oracle", {
      account: deployer,
      artifact: artifacts.Oracle,
      args: [DEX.address, ethPrice],
    });

    const staking = await env.deploy("MyUSDStaking", {
      account: deployer,
      artifact: artifacts.MyUSDStaking,
      args: [stablecoin.address, futureEngineAddress, rateController.address],
    });

    // Finally deploy the engine at the predicted address
    const engine = await env.deploy("MyUSDEngine", {
      account: deployer,
      artifact: artifacts.MyUSDEngine,
      args: [oracle.address, stablecoin.address, staking.address, rateController.address],
    });

    if (engine.address.toLowerCase() !== futureEngineAddress.toLowerCase()) {
      throw new Error(
        "Engine address does not match predicted address, did you add transactions above this line that would skew the nonce set for 'futureEngineAddress'?",
      );
    }

    // Deploy PSM extension contracts strictly AFTER engine deployment so nonce prediction above is untouched
    const mockUSDC = await env.deploy("MockUSDC", {
      account: deployer,
      artifact: artifacts.MockUSDC,
      args: [],
    });

    const psm = await env.deploy("MyUSDPSM", {
      account: deployer,
      artifact: artifacts.MyUSDPSM,
      args: [mockUSDC.address, stablecoin.address, 10n, 10n, parseEther("1000000")],
    });

    // Authorize PSM on MyUSD (idempotent)
    const currentPsm = (await env.read(stablecoin, {
      functionName: "psmContract",
      args: [],
    })) as `0x${string}`;
    if (currentPsm.toLowerCase() !== psm.address.toLowerCase()) {
      await env.execute(stablecoin, {
        functionName: "setPSMContract",
        args: [psm.address],
        account: deployer,
      });
    }

    // Enable public demo governance so demo UI controls work from any connected wallet
    const currentDemoMode = (await env.read(psm, {
      functionName: "publicDemoMode",
      args: [],
    })) as boolean;
    if (!currentDemoMode) {
      await env.execute(psm, {
        functionName: "setPublicDemoMode",
        args: [true],
        account: deployer,
      });
    }

    // Seed initial PSM USDC reserves (200,000 USDC -> ~199,800 MyUSD)
    const currentReserves = (await env.read(psm, {
      functionName: "usdcReserves",
      args: [],
    })) as bigint;
    if (currentReserves === 0n) {
      const seedUSDC = 200_000_000_000n; // 200,000 USDC (6 decimals)
      await env.execute(mockUSDC, {
        functionName: "mint",
        args: [deployer, seedUSDC],
        account: deployer,
      });
      await env.execute(mockUSDC, {
        functionName: "approve",
        args: [psm.address, seedUSDC],
        account: deployer,
      });
      await env.execute(psm, {
        functionName: "sellGem",
        args: [seedUSDC],
        account: deployer,
      });
    }

    if (env.name === "default" || env.name === "localhost") {
      // Set deployer ETH balance
      // hardhat_setBalance is not part of the provider's typed RPC schema, so we
      // narrow the request call signature for this single call.
      await (
        env.network.provider.request as unknown as (args: { method: string; params: string[] }) => Promise<null>
      )({
        method: "hardhat_setBalance",
        params: [deployer, `0x${parseEther("100000000000000000000").toString(16)}`],
      });

      // The deployer is going to provide liquidity to the DEX so that we can swap tokens
      // Using 100 ETH pool depth so DEX swaps & DEX<->PSM arbitrage visibly move the peg ($0.90 - $1.10)
      const currentLiquidity = (await env.read(DEX, {
        functionName: "totalLiquidity",
        args: [],
      })) as bigint;
      if (currentLiquidity === 0n) {
        const ethCollateralAmount = parseEther("10000000000000000000");
        const ethDEXAmount = parseEther("100");
        const myUSDAmount = ethPrice * 100n;

        // Borrow stablecoins
        await env.execute(engine, {
          functionName: "addCollateral",
          args: [],
          value: ethCollateralAmount,
          account: deployer,
        });
        await env.execute(engine, {
          functionName: "mintMyUSD",
          args: [myUSDAmount],
          account: deployer,
        });

        const confirmedBalance = (await env.read(stablecoin, {
          functionName: "balanceOf",
          args: [deployer],
        })) as bigint;
        // Use >= because deployer also received MyUSD from seeding the PSM above
        if (confirmedBalance >= myUSDAmount) {
          await env.execute(stablecoin, {
            functionName: "approve",
            args: [DEX.address, myUSDAmount],
            account: deployer,
          });
          await env.execute(DEX, {
            functionName: "init",
            args: [myUSDAmount],
            value: ethDEXAmount,
            account: deployer,
          });
        }
      }

      // Mint 50,000 MockUSDC extra to deployer for convenience during local demo
      await env.execute(mockUSDC, {
        functionName: "mint",
        args: [deployer, 50_000_000_000n],
        account: deployer,
      });

      // Set the owner of the engine and staking contracts
      if (CONTRACT_OWNER !== deployer) {
        await env.execute(engine, {
          functionName: "transferOwnership",
          args: [CONTRACT_OWNER],
          account: deployer,
        });
        await env.execute(staking, {
          functionName: "transferOwnership",
          args: [CONTRACT_OWNER],
          account: deployer,
        });
      }
    } else {
      // Live testnet branch: initialize DEX with a small amount so PriceGraph & Arbitrage Lab work out-of-the-box
      const currentLiquidity = (await env.read(DEX, {
        functionName: "totalLiquidity",
        args: [],
      })) as bigint;
      if (currentLiquidity === 0n) {
        const balanceHex = (await env.network.provider.request({
          method: "eth_getBalance",
          params: [deployer, "latest"],
        })) as `0x${string}`;
        const deployerBalance = BigInt(balanceHex);
        if (deployerBalance >= parseEther("0.002")) {
          const ethDEXAmount = parseEther("0.001");
          const myUSDAmount = (ethPrice * 1n) / 1000n;
          const confirmedBalance = (await env.read(stablecoin, {
            functionName: "balanceOf",
            args: [deployer],
          })) as bigint;
          if (confirmedBalance >= myUSDAmount) {
            await env.execute(stablecoin, {
              functionName: "approve",
              args: [DEX.address, myUSDAmount],
              account: deployer,
            });
            await env.execute(DEX, {
              functionName: "init",
              args: [myUSDAmount],
              value: ethDEXAmount,
              account: deployer,
            });
          }
        }
      }
    }
  },
  { tags: ["MyUSDEngine"] },
);
