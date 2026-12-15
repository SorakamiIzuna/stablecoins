# Roadmap: Stablecoin Challenge (MyUSD)

Tài liệu lộ trình thực hành từng bước dựa trên [guide.md](./guide.md) cho thử thách **Speedrun Ethereum — Decentralized Stablecoin (MyUSD)** (mô hình Single-Collateral Dai: thế chấp `ETH` để mint `MyUSD` neo giá theo `1 USD`).

---

## Kiểm tra môi trường hiện tại (`e:\stablecoins`)

- [x] `Node.js`: đã có `v26.12.0` (yêu cầu `>= v22.13.0`)
- [x] `Git`: đã có `2.56.0.windows.2`
- [x] `Yarn`: đã cài `1.22.22` global (dùng `Yarn 4.18.1` trong `src/`)
- [ ] PowerShell Execution Policy: hiện đang là `Undefined` (chặn `npm.ps1` / `npx.ps1`), hiện dùng qua `Makefile` (`make ...`) hoặc `npm.cmd` / `npx.cmd` / `yarn.cmd`; nếu muốn chạy trực tiếp `yarn` trong PowerShell thì chạy:
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```

---

## Giai đoạn 1: Chuẩn bị & Khởi tạo Project (Checkpoint 0 – 1)

### Checkpoint 0: Environment & Setup
- [x] Cài `yarn` (v1 hoặc v2+):
  ```powershell
  npm.cmd install -g yarn
  ```
- [ ] (Tùy chọn) Cài Foundry nếu định chọn framework Foundry thay vì Hardhat *(đã chọn Hardhat)*.
- [x] Tạo project challenge từ template Scaffold-ETH 2 vào `src/` (chọn **Hardhat**), thiết lập `Makefile` & `.gitignore` ở root và cài dependencies:
  ```powershell
  npx.cmd create-eth@2.1.0 -s hardhat -e scaffold-eth/se-2-challenges:challenge-stablecoins src
  ```
- [ ] Mở 3 terminal tại `e:\stablecoins` để chạy môi trường local:
  - Terminal 1: `make chain` *(hoặc `cd src && yarn chain`)*
  - Terminal 2: `make deploy` *(dùng `make deploy-reset` mỗi khi sửa contract và muốn deploy lại từ đầu)*
  - Terminal 3: `make start` → kiểm tra frontend tại `http://localhost:3000`

### Checkpoint 1: System Overview
- [x] Đọc và kiểm tra các contract trong `src/packages/hardhat/contracts/` (`make compile` pass `6 Solidity files` với `solc 0.8.30`):
  - `MyUSDEngine.sol` — **file chính bạn sẽ implement** (quản lý collateral, mint/burn, lãi suất, liquidation).
  - `MyUSD.sol` — ERC20 stablecoin (chỉ engine được mint/burn).
  - `DEX.sol` — sàn swap đơn giản cho cặp `ETH/MyUSD`, dùng để quan sát giá thị trường của `MyUSD`.
  - `Oracle.sol` — cung cấp giá `ETH/MyUSD` và `ETH/USD` (giá `ETH/USD` cố định tại thời điểm deploy).
  - `MyUSDStaking.sol` — cho phép stake `MyUSD` nhận yield từ savings rate, tạo lực mua.
  - `RateController.sol` — quản lý borrow rate và savings rate (2 đòn bẩy giữ peg `1 USD`).

---

## Giai đoạn 2: Implement Core Logic trong `MyUSDEngine.sol` (Checkpoint 2 – 7)

> Lưu ý: Phần logic Solidity cho các Checkpoint 2–7 và 9 đã implement xong trong `src/packages/hardhat/contracts/MyUSDEngine.sol` và pass **45/45** tests (`make test`). Các bước test thủ công trên giao diện `http://localhost:3000` sau `make deploy-reset` vẫn giữ để bạn tự chạy nghiệm thu trực quan.

### Checkpoint 2: Depositing Collateral & Understanding Value
- [x] Implement `addCollateral()` (`payable`):
  - Revert `Engine__InvalidAmount()` nếu `msg.value == 0`.
  - Cộng `msg.value` vào `s_userCollateral[msg.sender]`.
  - Emit `CollateralAdded`.
- [x] Implement `calculateCollateralValue(address user)`:
  - Lấy giá ETH hiện tại qua `i_oracle.getETHMyUSDPrice()` (precision `1e18`).
  - Tính và trả về `(collateralAmount * ethPrice) / PRECISION`.
- [ ] Redeploy (`make deploy-reset`) và test nạp ETH qua menu icon collateral bên phải UI, xác nhận địa chỉ xuất hiện ở bảng bên trái.

### Checkpoint 3: Interest Calculation System (Share-based)
> Quy ước lãi suất: `125` tương ứng `1.25%` năm, nên mỗi lần nhân với borrow rate cần chia cho `10000` (`100.00%`).

- [x] Implement `_getCurrentExchangeRate()`:
  - Nếu `totalDebtShares == 0`, trả về `debtExchangeRate` hiện tại.
  - Tính lãi tích lũy theo tổng giá trị nợ, `borrowRate`, và thời gian trôi qua kể từ `lastUpdateTime` (chia cho `SECONDS_PER_YEAR` và `10000`).
  - Trả về `debtExchangeRate` hiện tại cộng phần lãi quy đổi trên mỗi share.
- [x] Implement `_accrueInterest()`:
  - Cập nhật `debtExchangeRate` bằng `_getCurrentExchangeRate()`.
  - Cập nhật `lastUpdateTime` thành timestamp hiện tại.
- [x] Implement `_getMyUSDToShares(uint256 amount)`:
  - Quy đổi lượng `MyUSD` sang số lượng `debtShares` dựa vào `_getCurrentExchangeRate()`.

### Checkpoint 4: Minting MyUSD & Position Health
- [x] Implement `getCurrentDebtValue(address user)`:
  - Nếu `s_userDebtShares[user] == 0`, trả về `0`.
  - Trả về `(s_userDebtShares[user] * _getCurrentExchangeRate()) / PRECISION`.
- [x] Implement `calculatePositionRatio(address user)`:
  - Nếu debt value == `0`, trả về `type(uint256).max`.
  - Trả về `(collateralValue * PRECISION) / debtValue`.
- [x] Implement `_validatePosition(address user)` (`internal view`):
  - Kiểm tra `(positionRatio * 100) >= (COLLATERAL_RATIO * PRECISION)` (`COLLATERAL_RATIO = 150%`).
  - Revert `Engine__UnsafePositionRatio()` nếu không đạt.
- [x] Implement `mintMyUSD(uint256 mintAmount)`:
  - Revert `Engine__InvalidAmount()` nếu `mintAmount == 0`.
  - Tính `shares = _getMyUSDToShares(mintAmount)`, cộng vào `s_userDebtShares[msg.sender]` và `totalDebtShares`.
  - Gọi `_validatePosition(msg.sender)`.
  - Mint `MyUSD` cho `msg.sender` và emit `DebtSharesMinted`.
- [ ] Redeploy (`make deploy-reset`) và test mint `MyUSD` trên UI (kiểm tra balance và position ratio).

### Checkpoint 5: Accruing Interest & Managing Borrow Rates
- [x] Implement `setBorrowRate(uint256 newRate)`:
  - Chỉ cho phép `i_rateController` gọi.
  - Gọi `_accrueInterest()` để chốt lãi tích lũy trước khi đổi rate.
  - Cập nhật `borrowRate` và emit `BorrowRateUpdated`.
- [ ] Redeploy (`make deploy-reset`) và test chỉnh Borrow Rate trong mục **Rate Controls** trên UI.

### Checkpoint 6: Repaying Debt & Withdrawing Collateral
- [x] Implement `repayUpTo(uint256 amount)`:
  - Quy đổi `amount` sang `amountInShares` qua `_getMyUSDToShares(amount)`.
  - Nếu `amountInShares > s_userDebtShares[msg.sender]`, cap lại: gán `amountInShares = s_userDebtShares[msg.sender]` và tính lại `amount = getCurrentDebtValue(msg.sender)`.
  - Kiểm tra `i_myUSD.balanceOf(msg.sender) < amount` → revert `MyUSD__InsufficientBalance()`.
  - Kiểm tra `i_myUSD.allowance(msg.sender, address(this)) < amount` → revert `MyUSD__InsufficientAllowance()`.
  - Trừ `amountInShares` khỏi `s_userDebtShares[msg.sender]` và `totalDebtShares`.
  - Burn token: `i_myUSD.burnFrom(msg.sender, amount)` và emit `DebtSharesBurned`.
- [x] Implement `withdrawCollateral(uint256 amount)`:
  - Revert `Engine__InvalidAmount()` nếu `amount == 0`.
  - Revert `Engine__InsufficientCollateral()` nếu `s_userCollateral[msg.sender] < amount`.
  - Trừ `s_userCollateral[msg.sender]` trước khi chuyển ETH.
  - Nếu user còn nợ (`s_userDebtShares[msg.sender] > 0`), gọi `_validatePosition(msg.sender)`.
  - Chuyển ETH bằng `call` (handle lỗi bằng `Engine__TransferFailed()`).
  - Emit `CollateralWithdrawn` với giá ETH hiện tại.
- [ ] Redeploy (`make deploy-reset`) và test toàn bộ luồng deposit → mint → repay → withdraw trên UI.

### Checkpoint 7: Liquidation — Enforcing System Stability
- [x] Implement `isLiquidatable(address user)`:
  - Lấy `positionRatio = calculatePositionRatio(user)`.
  - Trả về `true` nếu `(positionRatio * 100) < COLLATERAL_RATIO * PRECISION`, ngược lại `false`.
- [x] Implement `liquidate(address user)`:
  - Kiểm tra `if (!isLiquidatable(user)) revert Engine__NotLiquidatable();`.
  - Lấy `userDebtValue`, `userCollateral`, `collateralValue`.
  - Kiểm tra balance & allowance của `msg.sender` cho `userDebtValue`.
  - Burn `userDebtValue` từ `msg.sender` qua `i_myUSD.burnFrom(msg.sender, userDebtValue)`.
  - Xóa nợ của `user`: trừ `s_userDebtShares[user]` khỏi `totalDebtShares` và gán `s_userDebtShares[user] = 0`.
  - Tính ETH thưởng cho liquidator:
    - `collateralToCoverDebt = (userDebtValue * userCollateral) / collateralValue`
    - `rewardAmount = (collateralToCoverDebt * LIQUIDATOR_REWARD) / 100` (`LIQUIDATOR_REWARD = 10%`)
    - `amountForLiquidator = collateralToCoverDebt + rewardAmount` (cap tối đa bằng `userCollateral`).
  - Trừ `s_userCollateral[user] -= amountForLiquidator`, chuyển ETH cho `msg.sender`, emit `Liquidation`.
- [x] Chạy unit test (`make test`): **45 passing** / 45 tests.
- [ ] Redeploy (`make deploy-reset`) và test liquidation trên UI:
  1. Tăng Borrow Rate lên rất cao (ví dụ `1000%`).
  2. Nạp collateral và mint tối đa sát ngưỡng `150%`.
  3. Mở tab ẩn danh tạo burner wallet thứ 2, nhận ETH từ faucet, swap ETH lấy dư `MyUSD` trên DEX.
  4. Khi vị thế tài khoản 1 chuyển sang trạng thái liquidatable, bấm **Liquidate** từ tài khoản 2.

---

## Giai đoạn 3: Mô phỏng thị trường & Cơ chế ổn định giá (Checkpoint 8 – 10)

### Checkpoint 8: Market Simulation (Borrow Side)
- [ ] Đảm bảo `yarn chain` đang chạy, chạy `yarn deploy --reset` (hoặc đặt borrow rate về `0`).
- [ ] Chạy script mô phỏng bot:
  ```powershell
  yarn simulate
  ```
- [ ] Quan sát console & frontend: bot nạp collateral, mint `MyUSD` rồi bán sang `ETH` làm giá `MyUSD` mất peg.
- [ ] Tăng borrow rate lên `30%` trên UI và quan sát bot đóng vị thế, tổng cung giảm và giá quay về peg.

### Checkpoint 9: Savings Rate & Market Dynamics
- [x] Quay lại `setBorrowRate` trong `MyUSDEngine.sol` và thêm ràng buộc đảm bảo borrow rate luôn đủ trả lãi cho người stake:
  ```solidity
  if (newRate < i_staking.savingsRate()) revert Engine__InvalidBorrowRate();
  ```
- [ ] Redeploy (`make deploy-reset`) và thử chỉnh cả **Borrow Rate** lẫn **Savings Rate** trên UI để quan sát tác động lên giá `MyUSD` trên Price Graph.

### Checkpoint 10: Simulation & Finding Equilibrium
- [ ] Chạy `yarn simulate` (lúc này gồm cả actor vay và actor mua `MyUSD` đem stake vào `MyUSDStaking.sol`).
- [ ] Chạy script điều khiển lãi suất tự động:
  ```powershell
  yarn interest-rate-controller
  ```
- [ ] Quan sát bot chuyển từ chế độ `TEMPERED` (tăng borrow rate để kéo giá về `1 USD`) sang `GROWTH` (hạ borrow rate, tăng savings rate), và bật **Show Rates** trên biểu đồ giá.

---

## Giai đoạn 4: Deploy Testnet, Ship Frontend & Nộp bài (Checkpoint 11 – 14)

### Checkpoint 11: Deploy Contracts to Public Testnet
- [ ] Chỉnh `defaultNetwork` trong `packages/hardhat/hardhat.config.ts` (ví dụ `sepolia`).
- [ ] Tạo ví deployer và kiểm tra số dư:
  ```powershell
  yarn generate
  yarn account
  ```
- [ ] Nạp ETH testnet (faucet) vào địa chỉ deployer.
- [ ] Deploy contract:
  ```powershell
  yarn deploy
  # hoặc: yarn deploy --network sepolia
  ```

### Checkpoint 12: Ship Frontend (Vercel)
- [ ] Đổi `targetNetwork` trong `packages/nextjs/scaffold.config.ts` sang `chains.sepolia` (hoặc network bạn đã deploy).
- [ ] (Tùy chọn) Đặt `burnerWalletMode: "allNetworks"` trong `packages/nextjs/scaffold.config.ts` nếu muốn dùng burner wallet trên testnet.
- [ ] (Khuyến nghị nếu gặp rate limit) Cấu hình API key riêng:
  - `ALCHEMY_API_KEY` trong `packages/hardhat/.env` và `packages/nextjs/.env.local` (hoặc trên Vercel env).
  - `ETHERSCAN_API_KEY` trong `packages/hardhat/.env`.
- [ ] Kiểm tra app local tại `http://localhost:3000` đang trỏ đúng testnet.
- [ ] Deploy lên Vercel:
  ```powershell
  yarn vercel:login
  yarn vercel
  # hoặc dùng `yarn vercel --prod` để deploy thẳng production URL
  ```

### Checkpoint 13: Contract Verification & Submit
- [ ] Verify contract trên Etherscan:
  ```powershell
  yarn verify --network your_network
  ```
- [ ] Tìm địa chỉ `MyUSDEngine` đã deploy trên Sepolia Etherscan và nộp URL (cùng URL app Vercel) lên **SpeedRunEthereum.com**.

### Checkpoint 14: Đọc mở rộng
- [ ] Tìm hiểu thêm về MakerDAO Peg Stability Module (PSM) và các stablecoin phi tập trung như `LUSD` (`BOLD`) và `RAI`.
