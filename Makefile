.PHONY: help install chain deploy deploy-reset start compile test lint format clean simulate controller account generate deploy-sepolia verify-sepolia vercel vercel-prod

SRC_DIR := src

help:
	@echo Available targets:
	@echo   make install           Install workspace dependencies
	@echo   make chain             Start local Hardhat blockchain
	@echo   make deploy            Deploy contracts to local network
	@echo   make deploy-reset      Redeploy contracts cleanly (--reset)
	@echo   make start             Start Next.js frontend at localhost:3000
	@echo   make compile           Compile Solidity smart contracts
	@echo   make test              Run Hardhat tests
	@echo   make lint              Run linters for frontend and contracts
	@echo   make format            Format code with Prettier
	@echo   make clean             Clean Hardhat artifacts and cache
	@echo   make simulate          Run market simulation bots
	@echo   make controller        Run automated interest rate controller
	@echo   make account           Show deployer account balances
	@echo   make generate          Generate deployer account mnemonic
	@echo   make deploy-sepolia    Deploy contracts to Sepolia testnet
	@echo   make verify-sepolia    Verify contracts on Sepolia Etherscan
	@echo   make vercel            Deploy frontend preview to Vercel
	@echo   make vercel-prod       Deploy frontend production to Vercel

install:
	cd $(SRC_DIR) && yarn install

chain:
	cd $(SRC_DIR) && yarn chain

deploy:
	cd $(SRC_DIR) && yarn deploy

deploy-reset:
	cd $(SRC_DIR) && yarn deploy --reset

start:
	cd $(SRC_DIR) && yarn start

compile:
	cd $(SRC_DIR) && yarn compile

test:
	cd $(SRC_DIR) && yarn test

lint:
	cd $(SRC_DIR) && yarn lint

format:
	cd $(SRC_DIR) && yarn format

clean:
	cd $(SRC_DIR) && yarn hardhat:clean

simulate:
	cd $(SRC_DIR) && yarn simulate

controller:
	cd $(SRC_DIR) && yarn interest-rate-controller

account:
	cd $(SRC_DIR) && yarn account

generate:
	cd $(SRC_DIR) && yarn generate

deploy-sepolia:
	cd $(SRC_DIR) && yarn deploy --network sepolia

verify-sepolia:
	cd $(SRC_DIR) && yarn verify --network sepolia

vercel:
	cd $(SRC_DIR) && yarn vercel

vercel-prod:
	cd $(SRC_DIR) && yarn vercel --prod
