# Hướng dẫn Demo & Triển khai mở rộng: Peg Stability Module (PSM) cho MyUSD

## 1. Kiến trúc tách nhánh (Không ảnh hưởng bài đã nộp)

Toàn bộ tính năng mở rộng **Peg Stability Module (PSM) & Arbitrage Lab** được phát triển trên nhánh riêng `feat/psm-extension`.

- Nhánh `main` và bản deploy **Sepolia** đã nộp trên **SpeedRunEthereum** được giữ nguyên 100%, không chỉnh sửa.
- Các contract gốc (`MyUSDEngine.sol`, `MyUSDStaking.sol`, `RateController.sol`, `DEX.sol`, `Oracle.sol`) giữ nguyên giao diện và logic cốt lõi.
- `MyUSD.sol` chỉ bổ sung quyền `psmContract` (qua hàm `setPSMContract()`) mà không đổi constructor nên vẫn tương thích ngược hoàn toàn (45/45 unit tests cũ vẫn pass).

### Các hợp đồng bổ sung
| Hợp đồng | Vai trò |
| --- | --- |
| `MockUSDC.sol` | Token USDC giả lập **6 decimals**, tích hợp hàm `faucet()` công khai (tối đa `100,000 USDC`/lần) cho demo. |
| `MyUSDPSM.sol` | Module ổn định neo giá theo mô hình MakerDAO PSM: hoán đổi 1:1 `USDC ↔ MyUSD` (quy đổi `6 ↔ 18 decimals`), thu phí `tin`/`tout` (bps), giới hạn `debtCeiling`, tách biệt `accumulatedFeesUSDC` khỏi `usdcReserves`, và tích hợp Circuit Breaker (`pause`/`unpause`). |

---

## 2. Khởi chạy Demo cục bộ (Localhost)

Mở 3 terminal tại `e:\stablecoins` (lưu ý đảm bảo đang ở nhánh `feat/psm-extension`):

1. **Terminal 1 — Khởi động blockchain cục bộ:**
   ```powershell
   make chain
   ```
2. **Terminal 2 — Deploy toàn bộ 8 smart contracts (kèm seed 200,000 USDC vào PSM và 100 ETH vào DEX):**
   ```powershell
   make deploy-reset
   ```
3. **Terminal 3 — Khởi động giao diện Next.js:**
   ```powershell
   make start
   ```
4. Mở trình duyệt truy cập: `http://localhost:3000/psm`

*(Tùy chọn: có thể chạy thêm `make test` để kiểm chứng toàn bộ unit tests của cả `MyUSDEngine` và `MyUSDPSM`.)*

---

## 3. Kịch bản thuyết trình Demo trực tiếp (5 bước)

1. **Lấy USDC từ Faucet:**
   Trên thẻ **PSM 1:1 Swap**, bấm **+10,000 USDC** hoặc **+50,000 USDC** để nhận `MockUSDC` (6 decimals) vào ví burner/MetaMask.
2. **Swap 1:1 qua PSM (`sellGem` / `buyGem`):**
   - Nhập `10,000` ở tab `USDC → MyUSD (sellGem)` để xem preview phí `tin = 0.10%` (`10 USDC`) và nhận `9,990 MyUSD`.
   - Quan sát **PSM Backing Reserves**, **Debt Ceiling Utilization** và bảng **PSM Activity Log** cập nhật trực tiếp theo tỷ lệ bảo chứng 1:1 chính xác.
3. **Gây sốc giá thị trường trên DEX (Depeg Simulation):**
   - Trong khung **Arbitrage Lab**, bấm **Buy MyUSD on DEX (Push > \$1)** hoặc **Dump MyUSD on DEX (Push < \$1)**.
   - Quan sát **DEX MyUSD Price** lệch rõ khỏi mốc `\$1.0000` và hiện badge `Above Peg` / `Below Peg`.
4. **Kinh doanh chênh lệch giá 1-click (Khôi phục Peg):**
   - Khi giá lệch ra ngoài dải `[1 - tout, 1 + tin]`, hệ thống tự phát hiện cơ hội arbitrage và hiển thị lợi nhuận ước tính.
   - Bấm **1-Click Arbitrage** để thực thi chu trình `PSM ↔ DEX` (mua rẻ, bán đắt) → quan sát giá `MyUSD` trên DEX kéo ngược về gần `\$1.00` và trạng thái cập nhật lại.
5. **Mô phỏng khủng hoảng SVB (03/2023) — Circuit Breaker & Governance:**
   - Trong khung **Risk Parameters & Circuit Breaker**, thử nhấn preset **Defense: 2.00% / 0.10%** hoặc giảm **Debt Ceiling** xuống `100,000 MyUSD` để xem cảnh báo vượt trần.
   - Nhấn **Pause PSM** với lý do `"SVB Crisis: USDC Depeg Protection"` → Banner cảnh báo đỏ xuất hiện, mọi lệnh `sellGem`/`buyGem` bị chặn hoàn toàn (`PSM__Paused`). Sau đó nhấn **Unpause PSM** để khôi phục giao dịch.

---

## 4. Triển khai riêng lên Public Testnet & Vercel (Không đụng bản `main`)

Khi muốn có một link public riêng cho phần mở rộng PSM:

### Bước A — Deploy contract lên testnet khác (khuyến nghị `baseSepolia` để tách biệt hẳn với `sepolia` cũ)
1. Kiểm tra ví deployer có ETH testnet trên `baseSepolia` (hoặc tạo ví mới):
   ```powershell
   cd e:\stablecoins\src
   yarn.cmd account
   ```
2. Deploy từ nhánh `feat/psm-extension`:
   ```powershell
   yarn.cmd deploy --network baseSepolia
   ```
   *(Nếu muốn deploy mới lên Sepolia ở một bộ địa chỉ contract khác: chạy `yarn.cmd deploy --network sepolia --reset` trên nhánh `feat/psm-extension` — nhưng tuyệt đối KHÔNG push đè lên `main`.)*
3. Script deploy tự động:
   - Giữ nguyên dự đoán nonce cho `MyUSDStaking` và `MyUSDEngine`.
   - Deploy `MockUSDC` & `MyUSDPSM`, bật `publicDemoMode`, seed `200,000 USDC` vào PSM.
   - Nếu ví deployer có `>= 0.02 ETH`, tự khởi tạo bể `DEX` (`0.01 ETH`) để Arbitrage Lab hoạt động ngay trên testnet.
   - Tự cập nhật `src/packages/nextjs/contracts/deployedContracts.ts`.

### Bước B — Trỏ Frontend sang testnet mới & tạo Vercel project riêng
1. Trong `src/packages/nextjs/scaffold.config.ts` (trên nhánh `feat/psm-extension`), đổi:
   ```ts
   targetNetworks: [chains.baseSepolia], // hoặc [chains.sepolia]
   ```
2. Commit & push nhánh mới lên GitHub:
   ```powershell
   git push -u origin feat/psm-extension
   ```
3. Trên **Vercel Dashboard**, tạo một **Project MỚI** (ví dụ `myusd-psm-demo`) trỏ tới cùng repo GitHub nhưng chọn:
   - **Root Directory:** `src/packages/nextjs`
   - **Production Branch:** `feat/psm-extension`
   - Giữ nguyên project Vercel cũ (đang trỏ branch `main`) để link đã nộp trên SpeedRunEthereum không bị thay đổi.
