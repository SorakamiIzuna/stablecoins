# BÁO CÁO NGHIÊN CỨU CHUYÊN ĐỀ: TỔNG QUAN VỀ STABLECOINS — KHÁI NIỆM, CƠ CHẾ HOẠT ĐỘNG, ỨNG DỤNG VÀ KHUNG PHÁP LÝ

---

| Thông tin báo cáo | Chi tiết |
| :--- | :--- |
| **Chủ đề** | Nghiên cứu tổng quan về Stablecoins (Tiền mã hóa ổn định giá) |
| **Nội dung trọng tâm** | Khái niệm, phân loại, cơ chế thiết lập & giữ neo giá, nghiên cứu điển hình (`MyUSD`), ứng dụng, rủi ro và khung pháp lý |
| **Cập nhật số liệu** | Tháng 12/2026 |
| **Độ dài dự kiến khi dàn trang** | ~15 – 18 trang A4 (Times New Roman 12–13pt, giãn dòng 1,3–1,5, kèm 6 bảng & 2 sơ đồ) |

---

## TÓM TẮT ĐIỀU HÀNH (EXECUTIVE SUMMARY)

**Stablecoin** (tiền mã hóa ổn định giá) là loại tài sản số được thiết kế nhằm duy trì giá trị ổn định so với một tài sản tham chiếu xác định — chủ yếu là đồng đô la Mỹ (USD) — qua đó khắc phục nhược điểm biến động giá mạnh của các tài sản mã hóa như Bitcoin hay Ethereum [1], [2]. Sau hơn một thập kỷ phát triển, stablecoin đã chuyển dịch từ công cụ trú ẩn trong giao dịch crypto thành lớp hạ tầng thanh toán và thanh khoản toàn cầu. Đến tháng 12/2026, tổng vốn hóa thị trường stablecoin đạt khoảng **277 – 280 tỷ USD** (sau khi lập đỉnh xấp xỉ **316 tỷ USD** vào tháng 6/2026), trong đó hai đồng bảo chứng tiền pháp định **USDT** (~61–65%) và **USDC** (~25–26,5%) chiếm trên 85% thị phần [3].

Báo cáo hệ thống hóa toàn diện bốn nội dung chính: (1) **Khái niệm, lịch sử và phân loại** gắn với *Bộ ba bất khả thi của Stablecoin*; (2) **Cách thiết lập và cơ chế hoạt động** của các mô hình fiat-backed, crypto-backed (CDP), thuật toán/tổng hợp delta-neutral, kết hợp **nghiên cứu điển hình mã nguồn thực tế** của hệ thống stablecoin phi tập trung `MyUSD` trên Ethereum; (3) **Ứng dụng thực tiễn** trong thanh toán xuyên biên giới, kiều hối, DeFi, phòng hộ lạm phát và token hóa tài sản thực (RWA); và (4) **Rủi ro, bài học lịch sử cùng khung pháp lý giai đoạn 2024–2026** (EU MiCA, Hoa Kỳ GENIUS Act, Singapore MAS, Hồng Kông và Việt Nam).

---

## MỤC LỤC

1. [Chương 1: Khái niệm, Bối cảnh hình thành và Phân loại Stablecoins](#chương-1-khái-niệm-bối-cảnh-hình-thành-và-phân-loại-stablecoins)
2. [Chương 2: Cách thiết lập và Cơ chế hoạt động của Stablecoins](#chương-2-cách-thiết-lập-và-cơ-chế-hoạt-động-của-stablecoins)
3. [Chương 3: Ứng dụng thực tiễn của Stablecoins](#chương-3-ứng-dụng-thực-tiễn-của-stablecoins)
4. [Chương 4: Rủi ro, Thách thức và Khung pháp lý toàn cầu](#chương-4-rủi-ro-thách-thức-và-khung-pháp-lý-toàn-cầu)
5. [Chương 5: Mở rộng thực nghiệm (PSM), Xu hướng phát triển và Kết luận](#chương-5-mở-rộng-thực-nghiệm-psm-xu-hướng-phát-triển-và-kết-luận)
6. [Tài liệu tham khảo](#tài-liệu-tham-khảo)

---

## CHƯƠNG 1: KHÁI NIỆM, BỐI CẢNH HÌNH THÀNH VÀ PHÂN LOẠI STABLECOINS

### 1.1. Khái niệm và bản chất kinh tế

Theo **Hội đồng Ổn định Tài chính (FSB)** và **Ngân hàng Thanh toán Quốc tế (BIS)**, **stablecoin** là một tài sản mã hóa (*crypto-asset*) hướng tới mục tiêu duy trì giá trị ổn định so với một tài sản tham chiếu cụ thể (tiền pháp định, hàng hóa) hoặc một rổ tài sản [1], [2]. Một *cơ chế stablecoin (stablecoin arrangement)* bao gồm đồng thời token trên blockchain, cấu trúc quản trị, hệ thống lưu ký dự trữ, quy trình phát hành – hoàn đổi và cơ chế kinh tế giữ giá thị trường bám sát mục tiêu (**neo giá — peg**, phổ biến nhất là 1 token = 1 USD) [1].

Về học thuật, Klages-Mundt và cộng sự (2020) chia bản chất thiết kế stablecoin thành hai cực: **hệ thống lưu ký (custodial)** dựa trên dự trữ ngoài chuỗi (*off-chain*) và cam kết pháp lý của tổ chức phát hành; và **hệ thống phi lưu ký (non-custodial)** vận hành tự động bằng hợp đồng thông minh, tài sản thế chấp trên chuỗi (*on-chain*) và động lực kinh tế học mã hóa (*cryptoeconomics*) [4]. Thuật ngữ *"stable"* chỉ phản ánh mục tiêu thiết kế, không đảm bảo miễn nhiễm với rủi ro **mất neo giá (depeg)** khi thị trường biến động mạnh hoặc niềm tin suy giảm [2].

### 1.2. Bối cảnh ra đời và vai trò cầu nối TradFi – DeFi

Mặc dù Bitcoin và Ethereum cho phép chuyển giá trị toàn cầu 24/7 không qua trung gian, biến động giá mạnh (5–15%/ngày) khiến chúng khó thực hiện trọn vẹn ba chức năng của tiền tệ: *phương tiện trao đổi*, *đơn vị đo lường giá trị* và *phương tiện lưu trữ giá trị* [5]. Stablecoin giải quyết nút thắt này bằng cách kết hợp **sự ổn định sức mua của tiền pháp định** (khoảng 98% tổng cung hiện neo theo USD [2]) với **ưu thế hạ tầng blockchain**: tất toán gần tức thời, hoạt động 24/7/365, phí chuyển khoản thấp và **khả năng lập trình (programmability)** qua hợp đồng thông minh [5]. Nhờ đó, stablecoin trở thành "cầu nối thanh khoản" giữa Tài chính truyền thống (TradFi) và Tài chính phi tập trung (DeFi).

### 1.3. Lược sử phát triển và quy mô thị trường (2014 – 2026)

* **2014:** **BitUSD** (thế chấp crypto) và **Tether (USDT)** (bảo chứng USD) đặt nền móng đầu tiên cho thị trường.
* **2017 – 2018:** **MakerDAO** ra mắt **DAI** (khởi đầu là *Single-Collateral DAI* thế chấp bằng ETH) mở ra kỷ nguyên stablecoin phi tập trung [6]; **Circle** và Coinbase giới thiệu **USDC** theo định hướng tuân thủ tại Mỹ.
* **2020 – 2022:** Tổng vốn hóa bùng nổ từ dưới 6 tỷ USD lên đỉnh >180 tỷ USD đầu năm 2022 trước cú sốc sụp đổ của stablecoin thuật toán **TerraUSD (UST)** (05/2022), làm bốc hơi ~40 tỷ USD vốn hóa [7].
* **2023:** Sự phá sản của Silicon Valley Bank (03/2023) làm đóng băng tạm thời 3,3 tỷ USD dự trữ USDC, khiến USDC mất neo xuống 0,87–0,90 USD trước khi hồi phục nhờ bảo lãnh tiền gửi của Chính phủ Mỹ [7].
* **2024 – 2026:** Giai đoạn định chế hóa với **MiCA** (EU, 30/06/2024) [8], **GENIUS Act** (Hoa Kỳ, 18/07/2025) [9], Pháp lệnh Stablecoins Hồng Kông (01/08/2025) [10]; MakerDAO tái cấu trúc thành **Sky Protocol** (phát hành **USDS** song hành DAI) [6], còn mô hình tổng hợp **Ethena USDe** tăng trưởng mạnh [11].

Theo **DefiLlama**, tổng vốn hóa thị trường bước vào năm 2026 ở mức ~308 tỷ USD, đạt đỉnh **~316 tỷ USD** vào tháng 6/2026 và điều chỉnh về **~277 – 280 tỷ USD** vào tháng 12/2026 [3].

**Bảng 1.1: Các Stablecoin dẫn đầu thị trường (tháng 12/2026)** [3], [6], [11]

| Stablecoin | Tổ chức / Giao thức | Cơ chế bảo chứng | Vốn hóa (12/2026) | Thị phần |
| :--- | :--- | :--- | :---: | :---: |
| **USDT** | Tether Limited | Tiền mặt, Tín phiếu Kho bạc Mỹ & Repo (off-chain) | ~170,0 tỷ USD | ~61 – 65% |
| **USDC** | Circle Internet Group | Tiền mặt & Quỹ Kho bạc Mỹ (Circle Reserve Fund) | ~69,0 tỷ USD | ~25 – 26,5% |
| **USDe** | Ethena Labs | Đô la tổng hợp trung hòa delta (Spot + Short Perps) | ~4,7 – 4,9 tỷ USD | ~1,7 – 1,8% |
| **USDS** | Sky Protocol (MakerDAO) | Thế chấp vượt mức đa tài sản (Crypto + RWA + PSM) | ~4,5 tỷ USD | ~1,6% |
| **DAI** | Sky Protocol (MakerDAO) | Thế chấp vượt mức đa tài sản (phiên bản kế thừa) | ~3,6 – 4,2 tỷ USD | ~1,3 – 1,5% |
| **Khác** | PYUSD, RLUSD, LUSD/BOLD, PAXG... | Fiat, Hàng hóa, Crypto CDP | ~24 – 28 tỷ USD | ~8 – 10% |

### 1.4. Phân loại Stablecoins theo cơ chế bảo chứng

Stablecoin được phân thành **4 nhóm chính** dựa trên tài sản đảm bảo [4], [5]:
1. **Bảo chứng bằng tiền pháp định (Fiat-backed):** Dự trữ 1:1 bằng tiền mặt, tín phiếu Kho bạc Mỹ ngắn hạn và hợp đồng repo qua đêm (USDT, USDC, PYUSD, RLUSD) [12], [13].
2. **Bảo chứng bằng hàng hóa (Commodity-backed):** Neo theo vàng vật chất hoặc hàng hóa lưu kho chuẩn kiểm định (PAX Gold — PAXG, Tether Gold — XAUt, 1 token = 1 troy ounce vàng).
3. **Bảo chứng bằng tài sản mã hóa (Crypto-backed / CDP):** Khóa tài sản crypto (ETH, wBTC, LSTs) trên chuỗi theo nguyên tắc **thế chấp vượt mức (over-collateralization)** (thường 110% – 150%+) kèm thanh lý tự động (DAI/USDS, LUSD/BOLD, RAI) [4], [6], [14].
4. **Thuật toán thuần túy & Đô la tổng hợp (Algorithmic / Delta-Neutral Synthetic):** Mô hình thuật toán không bảo chứng (như UST – LUNA) đã thất bại do vòng xoáy tử thần [7]; thế hệ mới chuyển sang mô hình **trung hòa delta** như Ethena USDe kết hợp tài sản *spot* và vị thế bán khống phái sinh [11].

**Bảng 1.2: So sánh đa tiêu chí giữa 4 nhóm Stablecoin**

| Tiêu chí | Fiat-backed | Commodity-backed | Crypto-backed (CDP) | Algorithmic / Delta-Neutral |
| :--- | :--- | :--- | :--- | :--- |
| **Đại diện** | USDT, USDC, PYUSD | PAXG, XAUt | DAI/USDS, LUSD/BOLD, RAI | UST *(đã sụp)*; USDe *(Delta-Neutral)* |
| **Tỷ lệ thế chấp** | 100% (1:1) | 100% (1:1 theo vàng) | > 100% (110% – 150%+) | < 100% *(UST)* / ~100% *(USDe)* |
| **Hiệu quả vốn** | Rất cao | Cao | Thấp – Trung bình | Rất cao |
| **Phi tập trung** | Thấp (có thể đóng băng ví) | Thấp (phụ thuộc kho lưu ký) | Cao (minh bạch on-chain) | Cao *(UST)* / Lai *(USDe dùng CEX)* |
| **Độ ổn định giá** | Rất cao | Theo giá hàng hóa | Cao nếu quản trị tốt | Rất kém *(UST)* / Trung bình–Cao *(USDe)* |
| **Rủi ro chính** | Ngân hàng, đối tác, pháp lý | Lưu ký vật chất, phí kho | Thanh lý dây chuyền, Oracle | Vòng xoáy tử thần *(UST)* / Funding âm *(USDe)* |

### 1.5. Bộ ba bất khả thi của Stablecoin (Stablecoin Trilemma)

Một giao thức stablecoin rất khó tối ưu đồng thời ba mục tiêu: **(1) Ổn định giá**, **(2) Phi tập trung & chống kiểm duyệt**, và **(3) Hiệu quả sử dụng vốn** [4]. Thực tế, mọi thiết kế đều phải đánh đổi: USDT/USDC chọn *Ổn định + Hiệu quả vốn* (hy sinh *Phi tập trung*); LUSD/RAI chọn *Ổn định + Phi tập trung* (hy sinh *Hiệu quả vốn* do thế chấp vượt mức); còn Terra UST chạy theo *Phi tập trung + Hiệu quả vốn* dẫn đến sụp đổ về *Ổn định giá*.

---

## CHƯƠNG 2: CÁCH THIẾT LẬP VÀ CƠ CHẾ HOẠT ĐỘNG CỦA STABLECOINS

Thiết lập một hệ thống stablecoin là xây dựng **vòng phản hồi cân bằng cung – cầu** để kéo giá thị trường $P_{\text{market}}$ hội tụ về giá mục tiêu $P_{\text{target}}$ (1 USD).

### 2.1. Stablecoin bảo chứng bằng tiền pháp định (Fiat-backed)

#### a. Kiến trúc và quy trình Phát hành (Mint) – Hoàn đổi (Redeem)
Hệ thống kết hợp hạ tầng lưu ký ngoài chuỗi với hợp đồng thông minh ERC-20/SPL trên chuỗi [12], [13]:
* **Phát hành:** Tổ chức ủy quyền (*Market Makers / Authorized Participants*) đã qua KYC/AML chuyển USD vào tài khoản lưu ký; tổ chức phát hành gọi hàm `mint()` đúc đúng lượng token 1:1.
* **Hoàn đổi:** Tổ chức ủy quyền gửi lại token để hợp đồng gọi `burn()` tiêu hủy vĩnh viễn, đồng thời ngân hàng chuyển trả USD tương ứng.

```mermaid
flowchart LR
    subgraph OffChain["Tài chính truyền thống (Off-Chain)"]
        Bank["Ngân hàng / Quỹ T-Bills<br/>(BlackRock, BNY Mellon...)"]
        Audit["Xác nhận độc lập<br/>(Deloitte, BDO Italia)"]
        Bank -. "Báo cáo định kỳ" .-> Audit
    end

    subgraph Issuer["Tổ chức phát hành (Circle / Tether)"]
        Core["Hệ thống Mint / Burn & KYC/AML"]
    end

    subgraph OnChain["Blockchain (On-Chain)"]
        SC["Smart Contract Token<br/>(ERC-20 / SPL + Blacklist)"]
        Market["Thị trường thứ cấp<br/>(CEX / DEX / Người dùng)"]
    end

    Market -- "1. Nạp USD (qua đối tác ủy quyền)" --> Bank
    Bank -- "2. Xác nhận dự trữ 1:1" --> Core
    Core -- "3. Gọi mint()" --> SC
    SC -- "4. Lưu hành & giao dịch" --> Market
    Market -- "5. Hoàn đổi token" --> Core
    Core -- "6. Gọi burn() & trả USD" --> Bank
```

#### b. Kinh doanh chênh lệch giá (Arbitrage) giữ peg và Quản trị dự trữ
* **Vòng phản hồi Arbitrage:** Khi $P_{\text{market}} < 1$ USD (ví dụ 0,995 USD), arbitrageur mua token giá rẻ trên sàn rồi hoàn đổi tại tổ chức phát hành lấy đúng 1,00 USD (thu lãi 0,5% trừ phí), tạo lực mua kéo giá trở về 1 USD. Ngược lại, khi $P_{\text{market}} > 1$ USD, arbitrageur nạp USD đúc mới và bán ra thị trường, tăng cung kéo giá hạ về 1 USD.
* **Cấu trúc dự trữ & Kiểm soát tuân thủ:** Phần lớn dự trữ nằm tại tín phiếu Kho bạc Mỹ kỳ hạn dưới 90 ngày và repo qua đêm. **Circle (USDC)** giữ ~80–85% dự trữ tại *Circle Reserve Fund (USDXX)* do BlackRock quản lý, BNY Mellon lưu ký và Deloitte xác nhận hàng tháng [13]. **Tether (USDT)** nắm giữ danh mục lớn tín phiếu Mỹ, repo cùng phần dự phòng vượt mức (*excess reserves*) bằng Bitcoin/vàng, xác nhận hàng quý bởi BDO Italia [12]. Hợp đồng thông minh của cả hai đều tích hợp quyền đóng băng địa chỉ ví (`blacklist`/`freeze`) nhằm tuân thủ yêu cầu pháp lý.

---

### 2.2. Stablecoin bảo chứng bằng tài sản mã hóa (Crypto-backed / CDP)

Các giao thức như **MakerDAO/Sky**, **Liquity** và **Reflexer** vận hành hoàn toàn bằng hợp đồng thông minh theo mô hình **Vị thế nợ thế chấp (CDP / Vault)** [4], [6].

#### a. Thế chấp vượt mức (Over-collateralization)
Người dùng khóa tài sản mã hóa (ví dụ ETH) có giá trị vượt trội so với lượng stablecoin được phép đúc. **Tỷ lệ thế chấp ($CR$)** được tính bằng:

$$CR = \frac{Q_{\text{collateral}} \times P_{\text{oracle}}}{D_{\text{debt}}} \times 100\%$$

Trong đó $Q_{\text{collateral}}$ là lượng tài sản thế chấp, $P_{\text{oracle}}$ là giá từ mạng **Oracle**, và $D_{\text{debt}}$ là tổng dư nợ gồm gốc và lãi tích lũy. Vị thế chỉ hợp lệ khi $CR \ge CR_{\min}$ (thường 110% ở Liquity V1 đến 150% ở Single-Collateral DAI / MyUSD) [6], [14].

#### b. Kế toán lãi suất theo cổ phần nợ (Share-based Interest Accounting)
Để tránh lặp qua hàng chục nghìn tài khoản khi tính lãi (tốn gas bất khả thi), giao thức quy đổi nợ thành **cổ phần nợ (*debt shares*)** kết hợp tỷ giá tích lũy toàn cục $R_t$: khi đúc $M$ stablecoin, người vay nhận $S = M / R_t$ cổ phần. Sau khoảng thời gian $\Delta t$ với lãi suất năm $r_b$:

$$R_{t + \Delta t} = R_t \cdot \left(1 + r_b \cdot \frac{\Delta t}{T_{\text{year}}}\right), \qquad D_{\text{user}} = S \times R_{t + \Delta t}$$

Cách thiết kế này giúp cập nhật lãi chính xác theo từng giây trong độ phức tạp $O(1)$.

#### c. Cơ chế Thanh lý (Liquidation) và Đòn bẩy giữ neo giá
* **Thanh lý bảo toàn khả năng thanh toán:** Khi $CR < CR_{\min}$, bất kỳ ai (*Liquidator*) đều có thể trả hộ khoản nợ (đốt stablecoin) để nhận lại phần tài sản thế chấp tương ứng **cộng tiền thưởng thanh lý (5% – 13%)**. Động lực lợi nhuận này thúc đẩy xử lý vị thế rủi ro trước khi $CR$ rơi xuống dưới 100% và phát sinh nợ xấu (*bad debt*) [4], [6].
* **Hai đòn bẩy lãi suất giữ peg:**
  1. *Lãi suất vay (Borrow Rate / Stability Fee):* Khi giá $< 1$ USD, tăng lãi suất vay làm tăng chi phí đòn bẩy, buộc người vay mua lại stablecoin trả nợ (triệt tiêu cung). Khi giá $> 1$ USD, giảm lãi suất vay khuyến khích đúc thêm.
  2. *Lãi suất tiết kiệm (Savings Rate — DSR/SSR):* Người nắm giữ gửi (*stake*) stablecoin nhận lợi suất trích từ lãi vay (với ràng buộc $r_{\text{borrow}} \ge r_{\text{savings}}$). Tăng lãi suất tiết kiệm tạo lực cầu mua gom trực tiếp khi giá dưới 1 USD [6].
* **Các biến thể nâng cao:**
  * **MakerDAO / Sky — Peg Stability Module (PSM):** Cho phép hoán đổi 1:1 giữa USDC và DAI/USDS để giữ peg chặt, nhưng đánh đổi bằng sự phụ thuộc vào tài sản tập trung [6].
  * **Liquity V1 (LUSD) & V2 (BOLD):** Áp dụng cơ chế **Quy đổi trực tiếp (*Hard Redemption*)** — cho phép đổi 1 LUSD/BOLD lấy đúng 1 USD tài sản thế chấp tạo sàn giá cứng — kết hợp *Stability Pool*. Liquity V2 (BOLD) còn cho phép người vay tự đặt lãi suất để tự điều tiết rủi ro bị quy đổi [14].
  * **Reflexer (RAI):** Bỏ neo cứng USD, dùng **bộ điều khiển PID** tự động điều chỉnh lãi suất hoàn đổi theo độ lệch giá thị trường, hướng tới ổn định phi tập trung thuần túy [15].

---

### 2.3. Stablecoin thuật toán và Đô la tổng hợp Delta-Neutral

* **Thuật toán thuần túy (Seigniorage — Terra UST):** Cơ chế đốt 1 USD LUNA đúc 1 UST không có tài sản ngoại sinh bảo chứng. Khi làn sóng rút vốn khỏi Anchor bùng phát (05/2022), việc ồ ạt đốt UST lấy LUNA làm nguồn cung LUNA phình to theo cấp số nhân, kích hoạt **vòng xoáy tử thần (death spiral)** xóa sổ toàn bộ hệ thống [7].
* **Đô la tổng hợp trung hòa delta (Ethena USDe):** Khi nhận tài sản giao ngay (như stETH), giao thức đúc USDe theo tỷ lệ 1:1 đồng thời mở vị thế **bán khống (*short*) hợp đồng tương lai vĩnh cửu** tương đương trên các sàn phái sinh (tài sản ký quỹ tách biệt qua *Off-Exchange Settlement — OES*) [11]. Tổng độ nhạy giá bằng 0 ($\Delta_{\text{spot}} + \Delta_{\text{short}} = 0$), giữ giá trị bảo chứng ổn định ~1 USD. Lợi suất cho **sUSDe** đến từ lợi suất staking và *funding rate* dương; ngược lại, rủi ro chính là *funding rate* âm kéo dài trong thị trường giá xuống và rủi ro đối tác sàn phái sinh [11].

---

### 2.4. Nghiên cứu điển hình: Thiết lập hệ thống Stablecoin phi tập trung `MyUSD` trên Ethereum

Để minh họa cụ thể cách triển khai stablecoin ở tầng mã nguồn, mục này phân tích hệ thống **MyUSD** — mô hình *Single-Collateral DAI* (thế chấp ETH, neo 1 USD) được lập trình bằng Solidity (`^0.8.20`) trên nền tảng Hardhat / Scaffold-ETH 2 theo chuẩn SpeedRunEthereum [16].

#### a. Kiến trúc 6 hợp đồng thông minh cốt lõi

```mermaid
flowchart TB
    User["Người vay"]
    Staker["Người gửi tiết kiệm"]
    Liq["Người thanh lý"]
    Bot["Bộ điều khiển lãi suất<br/>(Rate Controller Bot)"]

    subgraph CoreContracts["Hệ thống Smart Contracts MyUSD (EVM)"]
        Engine["MyUSDEngine.sol<br/>(Collateral, Mint/Burn, Debt Shares, Liquidation)"]
        Token["MyUSD.sol<br/>(ERC-20 + Virtual Balance)"]
        Staking["MyUSDStaking.sol<br/>(Stake MyUSD & Savings Rate)"]
        RC["RateController.sol<br/>(Cập nhật Borrow & Savings Rate)"]
        Oracle["Oracle.sol<br/>(Giá ETH/MyUSD & ETH/USD)"]
        DEX["DEX.sol<br/>(AMM ETH/MyUSD)"]
    end

    User -- "addCollateral / mintMyUSD / repayUpTo" --> Engine
    Liq -- "liquidate(user) + 10% thưởng" --> Engine
    Engine -- "mintTo / burnFrom" --> Token
    Engine -- "Đọc giá ETH/MyUSD" --> Oracle
    Oracle -- "currentPrice()" --> DEX
    User <-- "swap ETH <-> MyUSD" --> DEX
    Staker -- "stake / withdraw" --> Staking
    Staking <-- "virtual balance" --> Token
    Bot -- "setBorrowRate / setSavingsRate" --> RC
    RC -- "borrowRate >= savingsRate" --> Engine
    RC --> Staking
```

**Bảng 2.1: Vai trò và thông số kỹ thuật 6 hợp đồng trong dự án `MyUSD`** [16]

| Hợp đồng | Chức năng chính | Cơ chế kỹ thuật cốt lõi |
| :--- | :--- | :--- |
| `MyUSDEngine.sol` | Quản trị thế chấp, nợ, lãi vay và thanh lý | `COLLATERAL_RATIO = 150%`; `LIQUIDATOR_REWARD = 10%`; `PRECISION = 1e18`; lãi suất đơn vị bps (`100 bps = 1%`). |
| `MyUSD.sol` | Token chuẩn ERC-20 | Chỉ `MyUSDEngine` được phép `mintTo`/`burnFrom`. Ghi đè `balanceOf`, `_update`, `totalSupply` tạo **số dư ảo** tự tích lãi cho `MyUSDStaking`. |
| `MyUSDStaking.sol` | Gửi tiết kiệm `MyUSD` hưởng `savingsRate` | Kế toán cổ phần (`userShares`, `exchangeRate`) không cần vòng lặp; chống tái nhập bằng `ReentrancyGuard`. |
| `RateController.sol` | Đầu mối điều chỉnh lãi suất | Thực thi ràng buộc chéo $r_{\text{borrow}} \ge r_{\text{savings}}$ giữa Engine và Staking nhằm tránh thâm hụt hệ thống. |
| `DEX.sol` | Sàn AMM cặp `ETH / MyUSD` | Định giá theo công thức tích hằng số $y_{\text{out}} = \frac{x_{\text{in}} \cdot y_{\text{res}}}{x_{\text{res}} + x_{\text{in}}}$, phản ánh giá thị trường thực tế của `MyUSD`. |
| `Oracle.sol` | Cung cấp giá ETH quy đổi | Đọc giá tức thời từ `DEX.currentPrice()` (dự phòng `defaultPrice` khi chưa có thanh khoản); cố định `ETH/USD` trong bản mô phỏng để cô lập tác động của lãi suất. |

#### b. Công thức lõi trong `MyUSDEngine.sol` và Kết quả kiểm thử – mô phỏng
1. **Tích lũy lãi vay (`_getCurrentExchangeRate`):** Khi `setBorrowRate()` được gọi, lãi tích lũy từ `lastUpdateTime` được chốt vào `debtExchangeRate`:
   $$\Delta I = \frac{D_{\text{total}} \times r_{\text{borrow}} \times \Delta t}{365\text{ ngày} \times 10\,000}, \qquad R_{\text{new}} = R_{\text{old}} + \frac{\Delta I \times 10^{18}}{S_{\text{total}}}$$
2. **Đúc (`mintMyUSD`) và Trả nợ hoàn toàn (`repayUpTo`):** Sau khi quy đổi `mintAmount` sang cổ phần nợ, `_validatePosition()` kiểm tra điều kiện $\frac{V_{\text{collateral}} \times 10^{18}}{D_{\text{user}}} \times 100 \ge 150 \times 10^{18}$ (hoàn tác ngay nếu vi phạm). Khi trả nợ, `repayUpTo()` tự động cắt trần (*cap*) bằng đúng dư nợ thực tại block thực thi, tránh sót "bụi nợ" do lãi nhảy từng giây.
3. **Thanh lý (`liquidate`):** Khi $CR < 150\%$, người thanh lý đốt `MyUSD` bằng tổng nợ của vị thế rủi ro và nhận ETH thế chấp kèm 10% tiền thưởng (giới hạn không vượt quá tài sản ký quỹ):
   $$Q_{\text{cover}} = \frac{D_{\text{user}} \times Q_{\text{collateral}}}{V_{\text{collateral}}}, \qquad Q_{\text{liquidator}} = \min\!\left(Q_{\text{cover}} \times 1{,}10,\; Q_{\text{collateral}}\right)$$
4. **Kiểm thử & Mô phỏng cân bằng động:** Hợp đồng `MyUSDEngine.sol` vượt qua **45/45 bài kiểm thử đơn vị (unit tests)**. Trong kịch bản mô phỏng (`marketSimulator.ts` với 5 *Borrowers* dùng đòn bẩy tạo áp lực bán và 5 *Stakers* tạo lực mua khi lãi suất hấp dẫn), bộ điều khiển tự động (`interestRateController.ts`) dùng thuật toán **tìm kiếm nhị phân** trong dải $[2\%,\,30\%]$ qua hai pha [16]:
   * *Pha `TEMPERED`:* Đặt `savingsRate = 0%`, chỉ điều chỉnh `borrowRate` để chặn áp lực bán đòn bẩy và kéo giá `MyUSD` về 1 USD.
   * *Pha `GROWTH`:* Sau khi ổn định peg, kích hoạt `savingsRate` (duy trì biên chênh lệch `RATE_SPREAD = 1%` thấp hơn `borrowRate`) để thu hút *Stakers*, vừa giữ vững neo giá vừa mở rộng được tổng cung lưu hành.

---

## CHƯƠNG 3: ỨNG DỤNG THỰC TIỄN CỦA STABLECOINS

### 3.1. Thanh toán xuyên biên giới và Kiều hối

Hệ thống ngân hàng đại lý và mạng nhắn tin **SWIFT** truyền thống mất **2 – 5 ngày làm việc**, chỉ xử lý trong giờ hành chính và đội chi phí qua nhiều tầng trung gian. Theo **Ngân hàng Thế giới (World Bank — Remittance Prices Worldwide)**, phí gửi kiều hối trung bình toàn cầu cho khoản 200 USD vẫn ở mức **~6,36%** (kênh ngân hàng lên tới gần **15%**, châu Phi hạ Sahara vượt **8,4%**), cao gấp đôi **Mục tiêu UN SDG 10.c (< 3% vào năm 2030)** [19].

**Bảng 3.1: So sánh thanh toán xuyên biên giới truyền thống và Stablecoin** [18], [19]

| Tiêu chí | Ngân hàng / SWIFT | Fintech chuyển tiền số | Stablecoin (Layer-2, Solana, Tron...) |
| :--- | :--- | :--- | :--- |
| **Thời gian tất toán** | 2 – 5 ngày làm việc | Vài phút – 2 ngày | Vài giây – vài phút |
| **Giờ hoạt động** | Giờ hành chính | Phụ thuộc ngân hàng nội địa | 24/7/365 toàn cầu |
| **Chi phí on-chain** | ~6,4% – 15% tổng phí | ~3% – 5% tổng phí | < 0,01 USD – vài USD |
| **Chi phí đầu cuối** | Đã gộp phí + chênh FX | Đã gộp phí + chênh FX | Phụ thuộc cổng quy đổi *on/off-ramp* (~0,5% – 2,5%) |
| **Tự động hóa** | Thấp | Trung bình (API đóng) | Cao (lập trình qua smart contract) |

Dù chi phí chuyển khoản trên chuỗi gần như bằng 0, hiệu quả tiết kiệm thực tế vẫn phụ thuộc vào độ thanh khoản và chi phí của điểm quy đổi sang nội tệ (*on-ramp / off-ramp*) tại quốc gia nhận [19].

### 3.2. Hạ tầng cốt lõi của DeFi và Giao dịch tài sản số

Stablecoin là đồng tiền yết giá (*quote currency*) chủ đạo trên cả sàn tập trung (CEX) và sàn phi tập trung (DEX), giúp nhà đầu tư chốt lời hoặc phòng thủ tức thì mà không cần rút tiền về ngân hàng. Trong DeFi (Uniswap, Curve, Aave, Compound), stablecoin chiếm tỷ trọng thanh khoản vay – cho vay lớn nhất, làm tài sản ký quỹ cho phái sinh on-chain và giúp các bể thanh khoản ổn định hạn chế tổn thất tạm thời (*impermanent loss*).

### 3.3. Phòng hộ lạm phát và "Đô la hóa kỹ thuật số" tại các nền kinh tế mới nổi

Báo cáo của **Chainalysis** và **Visa** cho thấy nhu cầu thực tế mạnh nhất đến từ các quốc gia có lạm phát cao hoặc kiểm soát ngoại hối chặt [17], [18]:
* **Mỹ Latinh (Argentina, Venezuela, Brazil):** Người dân dùng USDT/USDC như tài khoản tiết kiệm USD kỹ thuật số để bảo toàn sức mua mà không cần tài khoản ngân hàng nước ngoài.
* **Châu Phi hạ Sahara (Nigeria) & Trung Đông (Thổ Nhĩ Kỳ):** Nigeria nằm trong nhóm dẫn đầu thế giới về khối lượng giao dịch stablecoin (hàng chục tỷ USD/năm), phục vụ thanh toán nhập khẩu và thương mại khi nguồn ngoại tệ khan hiếm [17], [18].
* **Châu Á – Thái Bình Dương:** Phát triển mạnh ở các hành lang kiều hối Đông Nam Á, thanh toán thương mại nhỏ lẻ và trả thù lao lao động tự do xuyên biên giới.

### 3.4. Tài chính doanh nghiệp, Thanh toán thương mại và Token hóa tài sản thực (RWA)

Giai đoạn 2024 – 2026 đánh dấu bước chuyển của stablecoin vào hạ tầng tài chính doanh nghiệp:
* **Thanh toán B2B và Global Payroll:** Chiếm phần lớn tốc độ tăng trưởng khối lượng giao dịch kinh tế thực, giúp doanh nghiệp giải phóng vốn lưu động bị "kẹt" trong chu kỳ thanh toán T+3/T+5 và trả lương toàn cầu tức thì [17], [18].
* **Tích hợp từ định chế thanh toán truyền thống:** **Visa** mở rộng thanh toán bù trừ (*settlement*) trực tiếp bằng USDC và mạng lưới thẻ chi tiêu liên kết stablecoin [18]; **Stripe** mua lại nền tảng hạ tầng stablecoin **Bridge** với giá **1,1 tỷ USD** nhằm cung cấp API thanh toán stablecoin cho doanh nghiệp toàn cầu [20]; **PayPal** mở rộng đồng **PYUSD** (phát hành cùng Paxos) trên đa chuỗi [20].
* **Chân tiền cho Token hóa Tài sản Thực (RWA):** Stablecoin là phương tiện tất toán tức thời 24/7 cho các quỹ Kho bạc token hóa như **BlackRock BUIDL** (hợp tác Securitize), mở đường cho thanh toán nguyên tử (*atomic DvP*) trên thị trường vốn [20].

---

## CHƯƠNG 4: RỦI RO, THÁCH THỨC VÀ KHUNG PHÁP LÝ TOÀN CẦU

### 4.1. Các nhóm rủi ro cốt lõi và bài học lịch sử

#### a. Rủi ro mất neo giá (Depeg) và Rút vốn hàng loạt (Digital Bank Run)
Ba cuộc khủng hoảng lớn trong lịch sử đã chứng minh tính dễ tổn thương của từng mô hình stablecoin:

**Bảng 4.1: Ba sự kiện khủng hoảng điển hình trong lịch sử Stablecoins** [7]

| Sự kiện | Thời điểm | Loại | Nguyên nhân trực tiếp | Hệ quả & Bài học |
| :--- | :---: | :--- | :--- | :--- |
| **MakerDAO "Black Thursday"** | 12/03/2020 | Crypto-backed (DAI) | ETH giảm >45% trong ngày; mạng Ethereum nghẽn nặng khiến Oracle trễ và bot thanh lý tê liệt. | Kẻ đầu cơ thắng đấu giá thanh lý với mức **0 DAI**, rút ~8,32 triệu USD ETH, gây ~5,67 triệu DAI nợ xấu. Bài học về cơ chế đấu giá và chống nghẽn mạng. |
| **Sụp đổ Terra (UST)** | 05/2022 | Algorithmic (UST) | Rút vốn ồ ạt khỏi Anchor (lãi 20% bất bền vững) kích hoạt vòng xoáy đốt UST – in LUNA. | Thổi bay **~40 tỷ USD** vốn hóa, kéo sập dây chuyền 3AC, Celsius, Voyager. Chứng minh mô hình thuật toán không bảo chứng không bền vững. |
| **USDC – Silicon Valley Bank** | 03/2023 | Fiat-backed (USDC) | Ngân hàng SVB phá sản làm đóng băng tạm thời **3,3 tỷ USD** (~8% dự trữ USDC). | USDC mất neo xuống **0,87–0,90 USD**, kéo theo DAI (qua PSM); phục hồi sau khi Bộ Tài chính, Fed và FDIC Mỹ bảo lãnh tiền gửi. Phơi bày rủi ro ngân hàng truyền thống. |

#### b. Rủi ro dự trữ, tập trung, kỹ thuật và ổn định vĩ mô
* **Minh bạch dự trữ & Kiểm duyệt:** Phần lớn nhà phát hành công bố báo cáo *xác nhận thời điểm (attestation)* thay vì *kiểm toán toàn diện* [12], [13]; đồng thời quyền đóng băng ví tạo rủi ro đơn điểm cho các giao thức DeFi phụ thuộc vào USDC/USDT.
* **Kỹ thuật Smart Contract & Oracle:** Lỗ hổng mã nguồn, tấn công tái nhập (*reentrancy*) hoặc thao túng giá Oracle tức thời bằng *flash loan* có thể gây rút cạn tài sản thế chấp.
* **Rủi ro vĩ mô (BIS, IMF, FSB):** (1) Nguy cơ **bán tháo trái phiếu Kho bạc Mỹ (*fire sales*)** nếu xảy ra làn sóng hoàn đổi quy mô lớn; (2) **Xói mòn chủ quyền tiền tệ** (*đô la hóa số*) và làm suy yếu quản lý dòng vốn tại các nền kinh tế mới nổi; (3) Rủi ro rửa tiền và tài trợ khủng bố (AML/CFT) đòi hỏi tuân thủ chuẩn **FATF** [1], [2], [21].

---

### 4.2. Toàn cảnh khung pháp lý toàn cầu và bối cảnh Việt Nam (2024 – 2026)

Dựa trên khuyến nghị tháng 7/2023 của **FSB** theo nguyên tắc *"Cùng hoạt động, cùng rủi ro, cùng quy định"* [1], các trung tâm tài chính lớn đã thiết lập khung pháp lý bắt buộc:

**Bảng 4.2: Đối chiếu khung pháp lý về Stablecoin giai đoạn 2024 – 2026** [8], [9], [10], [22], [23]

| Khu vực | Văn bản pháp lý | Hiệu lực | Quy định trọng tâm |
| :--- | :--- | :--- | :--- |
| **Liên minh Châu Âu (EU)** | **MiCA** — Regulation (EU) 2023/1114 [8] | **30/06/2024** (ART & EMT) | Phân loại *E-Money Tokens (EMT)* và *Asset-Referenced Tokens (ART)*; bắt buộc cấp phép, dự trữ tách biệt 1:1, quyền hoàn đổi ngang giá, cấm trả lãi trực tiếp cho EMT. |
| **Hoa Kỳ** | **GENIUS Act** — Public Law 119-27 (`S. 1582`) [9] | Ký **18/07/2025** (triển khai đến đầu 2027) | Luật liên bang đầu tiên cho *Payment Stablecoins*: bảo chứng 100% tiền mặt/T-bills ngắn hạn, cấm tái thế chấp, công bố dự trữ hàng tháng, kiểm toán độc lập và ưu tiên hoàn trả người nắm giữ khi phá sản. |
| **Singapore** | **Khung SCS của MAS** (luật hóa qua PSA) [22] | Công bố **15/08/2023** | Áp dụng cho stablecoin neo SGD hoặc tiền tệ G10 phát hành tại Singapore; yêu cầu dự trữ 100% tài sản thanh khoản cao, vốn tối thiểu và hoàn đổi ngang giá trong tối đa 5 ngày làm việc. |
| **Hồng Kông** | **Stablecoins Ordinance** (Cap. 656) [10] | **01/08/2025** | Bắt buộc cấp phép bởi HKMA với đơn vị phát hành stablecoin tham chiếu tiền pháp định (FRS) tại Hồng Kông, phát hành stablecoin neo HKD toàn cầu hoặc tiếp thị tới nhà đầu tư cá nhân Hồng Kông. |
| **Việt Nam** | **Luật Công nghiệp Công nghệ số 71/2025/QH15**; NĐ **94/2025/NĐ-CP** & NQ **05/2025/NQ-CP** [23] | Hiệu lực **01/01/2026** | Lần đầu luật hóa **tài sản số** (*tài sản ảo* và *tài sản mã hóa*) là tài sản hợp pháp, nhưng **loại trừ** tiền pháp định số/stablecoin neo tiền pháp định khỏi định nghĩa tài sản mã hóa thông thường để chịu quản lý chặt của pháp luật ngân hàng và **Ngân hàng Nhà nước**; không công nhận làm phương tiện thanh toán; triển khai **sandbox** fintech ngân hàng và thí điểm thị trường tài sản mã hóa [23]. |

Xu hướng pháp lý toàn cầu hội tụ vào bốn trụ cột: dự trữ 100% thanh khoản cao tách biệt tài sản công ty, quyền hoàn đổi 1:1 được bảo vệ bằng luật, công bố kiểm toán định kỳ và tuân thủ AML/CFT — qua đó củng cố lợi thế cho các tổ chức tuân thủ và loại dần mô hình thuật toán không bảo chứng.

---

## CHƯƠNG 5: MỞ RỘNG THỰC NGHIỆM (PSM), XU HƯỚNG PHÁT TRIỂN VÀ KẾT LUẬN

### 5.1. Mở rộng hệ thống `MyUSD`: Thiết kế và Triển khai Peg Stability Module (PSM)

Ở phiên bản lõi (Mục 2.4), `MyUSD` chỉ giữ neo giá gián tiếp thông qua lãi suất vay/tiết kiệm nên tốc độ hội tụ chậm khi thị trường biến động mạnh. Để khắc phục, nhóm mở rộng hệ thống theo mô hình **Peg Stability Module (PSM)** của MakerDAO/Sky [6] kết hợp cơ chế phòng thủ khủng hoảng SVB 03/2023 [7] trên nhánh riêng `feat/psm-extension` (không ảnh hưởng bản gốc trên nhánh `main`).

#### a. Kiến trúc hợp đồng mở rộng và kết quả triển khai trên Sepolia
* **`MockUSDC.sol`:** Token USDC giả lập chuẩn **6 decimals** kèm hàm `faucet()` công khai (tối đa `100.000 USDC`/lần) phục vụ kiểm thử trực tiếp.
* **`MyUSDPSM.sol`:** Cho phép hoán đổi 1:1 qua `sellGem` (`USDC → MyUSD`) và `buyGem` (`MyUSD → USDC`), tự quy đổi `DECIMAL_SCALE = 1e12` (`6 ↔ 18` decimals), thu phí `tin = tout = 0,10%` (tối đa 5%), trần nợ `debtCeiling = 1.000.000 MyUSD`. Tách biệt `accumulatedFeesUSDC` khỏi `usdcReserves()` đảm bảo bất biến bảo chứng 1:1, tích hợp cầu dao ngắt khẩn cấp (`pause/unpause`), `ReentrancyGuard` và `SafeERC20`.
* **`MyUSD.sol` & `DEX.sol`:** Bổ sung `setPSMContract()` không đổi constructor (tương thích ngược 45 tests gốc); sửa `DEX.currentPrice()` sang giá spot chính xác giúp bể thanh khoản nhỏ trên testnet (`0,001 ETH`) giữ đúng mốc `$1,00`.

**Bảng 5.1: Các hợp đồng mở rộng PSM và địa chỉ xác thực trên Sepolia Testnet**

| Hợp đồng | Vai trò & cơ chế mở rộng | Địa chỉ Sepolia (Verified) |
| :--- | :--- | :--- |
| `MyUSDPSM.sol` | Hoán đổi 1:1 `USDC ↔ MyUSD`, phí `tin/tout`, trần nợ `debtCeiling`, SVB Circuit Breaker | `0x3ee2f478209f7142e52322d444991188ccf73cfe` |
| `MockUSDC.sol` | Token USDC giả lập 6 decimals kèm `faucet()` công khai cho demo | `0x46e8efab2dd956e926c64664389de22296e6d809` |
| `MyUSD.sol` | Bổ sung quyền `psmContract` (`setPSMContract`), tương thích ngược constructor | `0x7efe2e2b083091bf11bf72fe8f39fc632a8f1c62` |
| `MyUSDEngine.sol` | Engine thế chấp ETH lõi (`CR=150%`, thanh lý `10%`), dùng chung `MyUSD` | `0x4ff9c6e1878fbb885eb08f807be1b41e549ee906` |
| `DEX.sol` | Sàn AMM `ETH/MyUSD` cải tiến giá spot (`0,001 ETH` khởi tạo) | `0xc94da5a2d96bd628c273d546b667befb9e3b94a9` |

**Kiểm chứng & triển khai:** Toàn bộ hệ thống vượt qua **61/61 unit tests** (45 tests lõi + 16 tests PSM gồm arbitrage 2 chiều `DEX ↔ PSM` và đổi chéo `MyUSDEngine → PSM`); xác thực **8/8 contracts** trên Sepolia Etherscan (seed sẵn `200.000 USDC` dự trữ PSM). Giao diện live độc lập đặt tại: `https://stablecoins-psm-demo.vercel.app/psm`.

#### b. Kịch bản Demo trực quan và Minh chứng giao diện
Trang `/psm` cho phép minh họa khép kín 4 bước trên Sepolia: (1) nhận `MockUSDC` từ Faucet và swap 1:1 qua `sellGem/buyGem`; (2) gây sốc giá DEX để đẩy `MyUSD` lệch khỏi `$1`; (3) bấm **1-Click Arbitrage** kéo giá về dải `[1-tout, 1+tin]`; và (4) mô phỏng khủng hoảng SVB bằng tăng phí phòng thủ `tin`, hạ trần nợ rồi kích hoạt **Circuit Breaker** (`PAUSED`).

> **[ KHUNG CHÈN ẢNH DEMO 1 ]** *Gợi ý: Giao diện `/psm` (`PsmStatsBar` + `PsmSwapCard`) — Faucet MockUSDC, hoán đổi 1:1 USDC ↔ MyUSD và thanh tiến độ Debt Ceiling trên Sepolia.*
> *Hình 5.1: Giao diện Peg Stability Module (PSM) — Faucet MockUSDC, hoán đổi 1:1 và giám sát dự trữ trên Sepolia*

> **[ KHUNG CHÈN ẢNH DEMO 2 ]** *Gợi ý: Arbitrage Lab (gây sốc giá DEX & 1-Click Arbitrage khôi phục peg `$1`) kết hợp bảng Risk Governance & SVB Circuit Breaker (trạng thái `PAUSED`).*
> *Hình 5.2: Thực nghiệm Arbitrage giữ neo giá (DEX ↔ PSM) và kích hoạt cầu dao ngắt khẩn cấp SVB Circuit Breaker*

### 5.2. Các xu hướng định hình tương lai

1. **Stablecoin sinh lời hai lớp:** Do MiCA và GENIUS Act hạn chế trả lãi trực tiếp, thị trường tách thành token thanh toán (`USDS`, `USDe`) và token tiết kiệm/RWA sinh lời (`sUSDS`, `sUSDe`, `BUIDL`) [6], [11], [20].
2. **CBDC & Sổ cái Hợp nhất (Unified Ledger):** BIS (2025) đề xuất kết hợp tiền NHTW, tiền gửi ngân hàng và trái phiếu token hóa [2]; stablecoin được cấp phép sẽ song hành và bổ trợ.
3. **Thanh toán AI Agents & đa dạng hóa tiền tệ:** Thanh toán vi mô tức thời phù hợp tác nhân AI tự chủ; các stablecoin phi-USD (EUR, SGD, HKD) mở rộng mạnh dưới khung pháp lý mới.

### 5.3. Kết luận

Stablecoin đã chuyển hóa từ công cụ giao dịch crypto thành hạ tầng thanh toán 24/7, công cụ phòng hộ lạm phát và nền tảng thanh khoản cho DeFi lẫn RWA. Thực nghiệm mã nguồn `MyUSD` cùng phần mở rộng **Peg Stability Module (PSM) & SVB Circuit Breaker** trên Sepolia khẳng định: **sự ổn định của stablecoin đến từ kỷ luật dự trữ, động lực kinh tế chặt chẽ và kiểm soát rủi ro kỹ thuật liên tục** — bao gồm giới hạn trần nợ, điều chỉnh phí phòng thủ và cầu dao ngắt khẩn cấp. Với khung pháp lý toàn cầu ngày càng rõ ràng và Luật Công nghiệp Công nghệ số 71/2025/QH15 tại Việt Nam, stablecoin đang bước vào giai đoạn chuẩn hóa và hội nhập sâu với tài chính số.

---

## TÀI LIỆU THAM KHẢO

> *Ghi chú: Các mã `[1]` – `[23]` khớp tuần tự với trích dẫn trong nội dung báo cáo (cập nhật tháng 12/2026).*

1. **Financial Stability Board (FSB)** (2023). *High-level Recommendations for the Regulation, Supervision and Oversight of Global Stablecoin Arrangements: Final report* (07/2023). https://www.fsb.org/
2. **Bank for International Settlements (BIS)** (2025). *Annual Economic Report 2025 — Chapter III: The next-generation monetary and financial system*. https://www.bis.org/publ/arpdf/ar2025e3.pdf
3. **DefiLlama** (2026). *Stablecoins Market Cap & Market Share Dashboard* (truy cập tháng 12/2026). https://defillama.com/stablecoins
4. **Klages-Mundt, A., Harz, D., Gudgeon, L., Liu, J.-Y., & Minca, A.** (2020). *Stablecoins 2.0: Economic Foundations and Risk-based Models*. ACM AFT '20, tr. 59–79. DOI: `10.1145/3419614.3423261`. https://arxiv.org/abs/2006.12388
5. **Ethereum Foundation** (2025). *Stablecoins — Overview, Types, and Use Cases*. https://ethereum.org/en/stablecoins/
6. **Sky Protocol (MakerDAO cũ)** (2025). *Sky Ecosystem & MakerDAO Technical Documentation (DAI, USDS, Vaults, SSR & PSM)*. https://docs.sky.money/
7. **Briola, A., Vidal-Tomás, D., Wang, Y., & Aste, T.** (2023). *Anatomy of a Stablecoin's failure: The Terra-Luna case*, Finance Research Letters, Vol. 51, Article 103358. DOI: `10.1016/j.frl.2022.103358` (`arXiv:2207.13914`); kết hợp báo cáo sự cố SVB–USDC (03/2023, Federal Reserve / FDIC / Circle) và MakerDAO Black Thursday (03/2020).
8. **European Parliament and Council** (2023). *Regulation (EU) 2023/1114 on markets in crypto-assets (MiCA)* (ART/EMT hiệu lực 30/06/2024). https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32023R1114
9. **United States Congress** (2025). *Guiding and Establishing National Innovation for U.S. Stablecoins (GENIUS) Act*, S. 1582 (119th Congress), Public Law No. 119-27 (ký ban hành 18/07/2025). https://www.congress.gov/bill/119th-congress/senate-bill/1582
10. **Hong Kong Monetary Authority (HKMA)** (2025). *Stablecoins Ordinance (Cap. 656)* (hiệu lực 01/08/2025). https://www.hkma.gov.hk/
11. **Ethena Labs** (2025). *Ethena Protocol Technical Documentation — USDe, Delta-Neutral Hedging & sUSDe*. https://docs.ethena.fi/
12. **Tether Operations Limited** (2026). *Tether Transparency & Quarterly Assurance Reports (BDO Italia)*. https://tether.to/en/transparency/
13. **Circle Internet Group** (2026). *USDC Transparency, Circle Reserve Fund (USDXX) & Monthly Assurance Reports (Deloitte)*. https://www.circle.com/transparency
14. **Liquity AG** (2025). *Liquity V1 (LUSD) & Liquity V2 (BOLD) Documentation*. https://docs.liquity.org/
15. **Reflexer Labs** (2024). *RAI Reflex Index Documentation — PID Controller Architecture*. https://docs.reflexer.finance/
16. **SpeedRunEthereum & BuidlGuidl** (2025). *Decentralized Stablecoin Challenge (MyUSD)* cùng mã nguồn triển khai và kiểm thử cục bộ (`MyUSDEngine.sol`, `MyUSD.sol`, `MyUSDStaking.sol`, `RateController.sol`, `Oracle.sol`, `DEX.sol`, `marketSimulator.ts`, `interestRateController.ts`). https://speedrunethereum.com/
17. **Chainalysis** (2025–2026). *The Geography of Cryptocurrency Report — Stablecoin Adoption & Emerging Markets*. https://www.chainalysis.com/
18. **Visa & Allium** (2025–2026). *Visa Onchain Analytics Dashboard & Stablecoin Settlement Research*. https://visaonchainanalytics.com/
19. **The World Bank** (2025–2026). *Remittance Prices Worldwide (RPW) & UN SDG Target 10.c Tracking*. https://remittanceprices.worldbank.org/
20. **Stripe, PayPal & BlackRock** (2024–2026). Công bố chính thức về thương vụ Stripe mua lại Bridge (1,1 tỷ USD), PayPal USD (PYUSD — Paxos) và Quỹ BlackRock USD Institutional Digital Liquidity Fund (BUIDL — Securitize).
21. **IMF & FSB** (2023–2025). *IMF-FSB Synthesis Paper: Policies for Crypto-Assets* và phân tích rủi ro vĩ mô của stablecoin. https://www.imf.org/
22. **Monetary Authority of Singapore (MAS)** (2023). *MAS Finalises Stablecoin Regulatory Framework* (15/08/2023). https://www.mas.gov.sg/
23. **Quốc hội & Chính phủ nước CHXHCN Việt Nam** (2025). *Luật Công nghiệp Công nghệ số số 71/2025/QH15* (thông qua 14/06/2025, hiệu lực 01/01/2026); *Nghị định 94/2025/NĐ-CP* (Cơ chế thử nghiệm có kiểm soát trong lĩnh vực ngân hàng); *Nghị quyết 05/2025/NQ-CP* (thí điểm thị trường tài sản mã hóa).
