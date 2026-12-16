# portfolio-v2 — web cá nhân, workspace và admin

Ba phần trong một codebase:

| Phần | URL | Ai xem |
|---|---|---|
| **Trang công khai** | `/vi`, `/en` | client, nhà tuyển dụng |
| **Workspace** | `/vi/workspace` | chỉ bạn, sau đăng nhập |
| **Admin nội dung** | `/admin` | chỉ bạn, Payload CMS |

Trang công khai chạy tĩnh và nhanh; workspace là nơi chứa công cụ làm việc; admin là nơi
sửa nội dung dự án mà không cần mở code.

## Chạy thử

```bash
nvm use                 # Node 20.9+ (.nvmrc ghi 22)
cp .env.example .env
npm install
npm run dev
```

- Trang công khai: http://localhost:3000/vi
- Workspace: http://localhost:3000/vi/login — lần đầu (DB chưa có tài khoản) trang này
  hiện form **tạo tài khoản chủ sở hữu**; tạo xong là vào thẳng công cụ
- Admin: http://localhost:3000/admin — dùng chung tài khoản đó

Lần đầu chạy với `payload.db` mới, dùng `npm run dev`: Payload chỉ tự tạo bảng ở chế độ dev.
`npm start` trên DB rỗng sẽ hiện thông báo "Chưa kết nối được cơ sở dữ liệu".

Bản production: `npm run build && npm start`

## Phiên bản đang dùng

| Gói | Bản |
|---|---|
| next | 16.5.1 |
| react | 19.3.1 |
| next-intl | 4.17.2 |
| tailwindcss | 4.3.5 |
| payload | 3.96.0 |

**Khoá version khi deploy.** `@payloadcms/next` 3.96 khai peer dependency là
`next >=16.4.5 <17`, nên đừng `npm update` bừa — nâng Next lên bản Payload chưa hỗ trợ
là vỡ build. Nâng cấp có chủ đích, kiểm bản tương thích của Payload trước.

## Ba điều dễ mất thời gian nhất

1. **`src/proxy.ts`, không phải `middleware.ts`, và phải nằm trong `src/`.**
   Next.js 16 đổi tên `middleware.ts` → `proxy.ts`. Thêm nữa, project có thư mục `src/`
   thì Next tìm file ở `src/proxy.ts`; để ở gốc thì **không chạy và không báo lỗi gì**.
   Triệu chứng: `/` trả 404 thay vì chuyển sang `/vi`, và cổng đăng nhập workspace
   không hoạt động — nhưng `/vi` vẫn vào được bình thường nên rất dễ bỏ qua.
2. **Font self-host từ npm, không dùng `next/font/google`.** `next/font` tải font từ
   Google lúc *build*, nên máy build phải vào được `fonts.googleapis.com`. Ở đây dùng
   `@fontsource/be-vietnam-pro`: không cần mạng lúc build, không request sang Google
   lúc chạy. Đánh đổi: không có `<link rel=preload>` tự động như `next/font`.
3. **Payload cần nằm ngoài `[locale]`.** Admin ở `src/app/(payload)/`, trang công khai ở
   `src/app/[locale]/`. Segment tĩnh `/admin` thắng segment động `/[locale]`, và
   `/admin` đã được loại khỏi matcher của proxy.

## Đăng nhập và phiên

Một tài khoản Payload dùng chung cho `/admin` và workspace. Không còn mật khẩu chung
`WORKSPACE_PASSWORD`.

| | |
|---|---|
| Phiên | JWT `payload-token`, httpOnly, SameSite=Lax, Secure khi production, sống **7 ngày** |
| Thu hồi | Mỗi lần đăng nhập là một session lưu trong DB (`useSessions`). Đăng xuất = xoá session, token cũ vô hiệu ngay cả khi còn hạn |
| Sai mật khẩu | 5 lần → khoá **15 phút**, Payload tự đếm và tự mở |
| Vai trò | `owner`: toàn quyền, quản lý tài khoản. `editor`: workspace + `/admin`, sửa được nội dung. `member`: chỉ dùng công cụ workspace, không vào `/admin`, không ghi được nội dung |
| Trạng thái | `pending` (chờ duyệt) · `active` · `suspended` (bị khoá). Chỉ `active` mới đăng nhập được; kiểm trong hook `beforeLogin` sau khi mật khẩu đúng, nên sai mật khẩu không lộ trạng thái |

**Hai lớp kiểm tra**

1. `src/proxy.ts` xác minh chữ ký và hạn của JWT (dùng `jose`, không chạm DB). Chặn
   cookie tự chế và token ký bằng khoá khác, chuyển sang `/login?next=…`.
2. `src/app/[locale]/workspace/layout.tsx` gọi `payload.auth()`: kiểm thêm session còn
   trong DB hay đã bị thu hồi. Vì vậy các trang workspace render động, không còn tĩnh.

Proxy **không** tự chuyển `/login` → workspace dựa trên JWT, vì token còn chữ ký đúng
nhưng session đã bị thu hồi sẽ thành vòng lặp với layout. Trang login tự kiểm đầy đủ.

**Giao diện**

- `/login` có ba trạng thái: DB chưa sẵn sàng → hướng dẫn; chưa có tài khoản → tạo
  tài khoản owner ngay tại trang (`setupOwnerAction`, chỉ chạy khi bảng users rỗng);
  đã có → đăng nhập. Trên web đã deploy, tạo tài khoản ngay sau khi deploy, vì trước đó ai
  mở trang cũng tạo được owner (giống `/admin/create-first-user` của Payload).
- Header công khai: nút chìa khoá (chưa đăng nhập) hoặc chip tên (đã đăng nhập). Trang
  công khai vẫn tĩnh: trạng thái đọc từ cookie gợi ý `ep_user` (không httpOnly, chỉ chứa
  tên, không có quyền gì). Proxy giữ nó khớp với JWT thật.
- Workspace: menu tài khoản (Tài khoản, Trang quản trị, Đăng xuất, Đăng xuất mọi thiết bị).
- `/workspace/account`: hồ sơ, đổi mật khẩu (đăng xuất các thiết bị khác), danh sách
  phiên đang hoạt động, thu hồi từng thiết bị.

**Đăng ký và duyệt tài khoản**

- `/register`: ai cũng đăng ký được (tên, email, mật khẩu, lời nhắn). Tài khoản tạo ra là
  `member` + `pending`, chưa đăng nhập được cho tới khi owner duyệt.
- `/workspace/users` (chỉ owner; sidebar "Quản trị" có badge số tài khoản chờ duyệt):
  - Tab Chờ duyệt: duyệt làm member hoặc editor, hoặc từ chối (xoá).
  - Bảng tài khoản: đổi vai trò, khoá / mở khoá, đăng xuất mọi phiên, đặt lại mật khẩu
    (mật khẩu mới hiện một lần), xoá. Khoá hoặc đặt lại mật khẩu đăng xuất người đó ngay.
  - Tạo tài khoản trực tiếp (kích hoạt luôn), để trống mật khẩu thì hệ thống tự sinh.
  - Không tự thao tác lên chính mình, không gỡ được owner đang hoạt động cuối cùng.
- Logic ở `src/lib/users-actions.ts` (mỗi action tự kiểm lại quyền owner) và quyền
  collection ở `src/access/index.ts`.

**Thêm cột vào bảng users khi DB local đã có dữ liệu:** schema push của Payload trên
SQLite có lúc hỏng (`no such column: …` khi chép sang `__new_users`). DB local là để
thử: xoá `payload.db` rồi chạy lại `npm run dev`. Trên server dùng migration (bên dưới).

**Trước khi deploy:** đặt `PAYLOAD_SECRET` thành chuỗi ngẫu nhiên (`openssl rand -hex 32`).
Để mặc định thì ai đọc được repo cũng ký được JWT giả. Đổi secret = mọi phiên mất hiệu lực.

## Workspace: thêm công cụ mới

Đây là phần được thiết kế để sống lâu. **Thêm một công cụ = thêm một entry + một file.**

```ts
// src/modules/registry.ts
{
  id: "loudness",
  name: { vi: "Loudness", en: "Loudness" },
  summary: { vi: "...", en: "..." },
  category: "video",
  keywords: ["lufs", "loudness", "am thanh"],
  Component: dynamic(() => import("./loudness/ui").then((m) => m.LoudnessTool)),
}
```

Xong. Sidebar, bảng điều khiển, command palette ⌘K và router **đều đọc từ danh sách
đó** — không phải sửa chỗ nào khác. Route `/workspace/[tool]` là một file duy nhất phục
vụ mọi công cụ.

Mỗi `Component` được `dynamic` import, nên JS của một công cụ chỉ tải khi mở đúng trang
công cụ đó. ⌘K cũng chỉ tải khi bấm lần đầu.

### Năm công cụ đã có

| Công cụ | Làm gì |
|---|---|
| **Timecode** | Đổi timecode ↔ frame ↔ giây thực, 9 frame rate, xử lý drop-frame đúng chuẩn SMPTE |
| **Thông số giao file** | Thông số xuất cho YouTube / TikTok / Reels / màn LED, kèm checklist và link nguồn |
| **Đặt tên file** | Sinh tên theo quy ước, bỏ dấu tiếng Việt tự động, kèm script rename hàng loạt |
| **Dung lượng & thẻ nhớ** | Ước GB cần chuẩn bị, số thẻ mỗi máy, một thẻ quay được bao lâu |
| **Chữ 3D** | Tải video agent → nghe lời thoại → tự dựng chữ 3D theo giọng, tách nền cho chữ nằm sau lưng → sửa → xuất MP4 hoặc Final Cut |

Phần toán timecode có **14 test đã pass**, gồm 36.000 mẫu round-trip qua cả 9 frame
rate. Drop-frame là chỗ sai nhiều nhất: 29.97 bỏ 2 *số đếm* mỗi phút (59.94 bỏ 4), trừ
các phút chia hết cho 10 — không hề mất hình. Mốc để kiểm: frame 1800 ở 29.97 DF phải
ra `00:01:00;02`, và `01:00:00;00` phải là frame 107892.

Số liệu nền tảng trong công cụ delivery lấy từ trang hỗ trợ chính thức của YouTube
(bảng bitrate SDR) và khuyến nghị của TikTok/Instagram, **có ghi nguồn ngay trong giao
diện**. Thông số nền tảng thay đổi theo thời gian — trước đợt giao file quan trọng, mở
link nguồn đối chiếu lại.

### Chữ 3D — `src/modules/text3d/`

Mọi bước chạy trong trình duyệt, video không rời máy. Cần Chrome/Edge trên máy tính
(WebCodecs, WebGPU, File System Access).

| Bước | File | Dùng gì |
|---|---|---|
| Đọc video, âm thanh, khung hình | `media.ts` | mediabunny (WebCodecs), đọc file 4K không nạp hết vào RAM |
| Nghe lời thoại, mốc thời gian từng từ | `transcribe.ts`, `whisper.worker.ts` | Whisper (transformers.js) trong Web Worker. Turbo ~560 MB cần WebGPU, small ~250 MB. Tải lần đầu rồi nằm trong cache trình duyệt |
| Bắt từ khoá | `keywords.ts` | Luật + từ điển tiếng Việt: giá, m², phòng ngủ, tên dự án, quận, tiện ích. Không gọi AI, đoán trước được |
| Tách người, tìm mặt | `segment.ts` | MediaPipe selfie multiclass + face detector, GPU |
| "Đạo diễn" hiệu ứng | `director.ts` | Chọn hiệu ứng vào/ra theo loại từ, độ nhấn giọng (RMS), tốc độ nói; không lặp hiệu ứng; cú đẩy camera khi nhấn mạnh; đặt chữ sau đầu hoặc dưới cằm |
| Animation từng chữ cái | `anim.ts` | Hàm thuần theo thời gian → xem trước và xuất giống hệt nhau |
| Dựng 3D, ghép lớp | `renderer.ts`, `compositor.ts` | three.js; video → chữ sau lưng → người đã tách → chữ trước mặt |
| Xuất MP4 | `export-mp4.ts` | mediabunny Conversion: H.264, copy nguyên tiếng gốc |
| Xuất Final Cut | `export-fcp.ts`, `fcpxml.ts` | ProRes 4444 alpha bằng ffmpeg.wasm (`public/vendor/ffmpeg`), FCPXML 1.9 đã kiểm bằng DTD của Apple |

Dự án (chữ, thời gian, vị trí; không có video) tự lưu vào IndexedDB, mở lại đúng file là
sửa tiếp được.

Test nhanh phần logic: bắt từ khoá + đạo diễn chạy được ngoài trình duyệt (hàm thuần).
Thêm từ khoá ngành: sửa `UNITS`, `FEATURES`, `PLACES` trong `keywords.ts`.

Giới hạn đã biết:
- Mặt nạ tách người từ model 256 px, phóng lên 4K nên viền tóc mềm; chỉnh "Viền tách
  người mềm" trong tab Chữ.
- Xuất Final Cut mã hoá ProRes bằng CPU: lớp 4K ~1–2 khung/giây. Chọn lớp 1080p nếu cần nhanh.
- Bản Final Cut không có cú đẩy camera (MP4 thì có).

## Admin: Payload CMS v3

`/admin`. Lần đầu vào sẽ yêu cầu tạo user đầu tiên.

Ba collection: **Projects**, **Media**, **Users**.

Lý do chọn Payload thay vì tự viết admin nằm ở `localized: true`: mỗi field gắn cờ đó
tự động có hai bản vi/en trong admin, chuyển qua lại bằng bộ chọn locale ở góc. Tự viết
phần này mất vài tuần.

Collection Projects có draft/version, tabs tách nội dung case study khỏi phần thông tin,
và `Media` tự cắt sẵn ba kích thước (540 / 1080 / 2160 px, WebP) để không bao giờ đẩy
ảnh 4K xuống điện thoại. Field `alt` là **bắt buộc**.

### Database: SQLite ở local, Postgres trên Vercel

`DATABASE_URI` quyết định adapter (xem `src/payload.config.ts`):

| | Local | Vercel |
|---|---|---|
| DB | `file:./payload.db` (SQLite) | Neon Postgres, connection string **đã pool** |
| Tạo bảng | Payload tự push khi `npm run dev` | Migration trong `src/migrations/`, tự chạy khi build/khởi động (`prodMigrations`) |
| Ảnh upload | `public/uploads` | Vercel Blob (bật khi có `BLOB_READ_WRITE_TOKEN`, upload thẳng từ trình duyệt nên không vướng giới hạn 4.5 MB) |

Nhận cả `DATABASE_URL` / `POSTGRES_URL` do tích hợp Neon của Vercel tự thêm. Trên
Vercel mà không có Postgres hoặc `PAYLOAD_SECRET` còn mặc định thì build dừng với lỗi
nói rõ thiếu gì.

**Đổi schema (thêm field, collection) thì phải tạo migration**, không thì Postgres trên
server thiếu cột:

```bash
# cần một Postgres để so (Neon branch dev, hoặc DB local)
DATABASE_URI=postgres://... npm run migrate:create -- ten_thay_doi
DATABASE_URI=postgres://... npm run migrate          # chạy thử
npm run migrate:status
git add src/migrations                              # commit cả .ts và .json
```

Thêm component admin hoặc plugin mới thì chạy `npm run generate:importmap` rồi commit
`src/app/(payload)/admin/importMap.js`.

Dùng `npm run …` thay vì `npx payload migrate…`: CLI gốc nạp config bằng tsx và chết
với `TypeError: Illegal constructor` (undici bị nạp hai lần). `scripts/db.mjs` nạp bằng
jiti nên chạy được.

### Deploy lên Vercel

1. Vercel → **Add New Project** → chọn repo, **Root Directory = `portfolio-v2`**.
2. Tab **Storage**: tạo **Neon** (Postgres) và **Blob**, gắn vào project. Vercel tự thêm
   `DATABASE_URL` và `BLOB_READ_WRITE_TOKEN`.
3. **Settings → Environment Variables** (Production):
   - `PAYLOAD_SECRET` = kết quả `openssl rand -hex 32`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (≥ 10 ký tự), `ADMIN_NAME` — tài khoản owner tạo
     tự động khi DB còn trống. Nhờ vậy không có lúc nào người lạ mở `/login` tạo owner.
4. **Deploy**. Build chạy migration và tạo owner. Mở `/vi/login`, đăng nhập bằng
   `ADMIN_EMAIL`, đổi mật khẩu ở trang Tài khoản, rồi có thể xoá `ADMIN_PASSWORD`
   khỏi Vercel (tài khoản đã có thì biến này không còn được dùng).

Không đặt `ADMIN_*` cũng được: `/login` sẽ hiện form tạo owner, nhưng phải tạo ngay
sau khi deploy.

## Ngân sách hiệu năng

| Chỉ số | Mục tiêu | Đã làm gì |
|---|---|---|
| LCP (ảnh hero) | < 2,0 s | AVIF bật trong `next.config.ts`, chỉ một ảnh `priority` |
| INP | < 200 ms | Server Component mặc định; client chỉ ở đảo tương tác |
| CLS | < 0,1 | `aspect-ratio` trên mọi chỗ chứa ảnh |
| JS trang chủ | đo được 239 KB gzip (trước đợt 3D: 192 KB) | Motion (LazyMotion) + Lenis ~47 KB; three.js **không** nằm ở đây |
| Cảnh 3D hero | 238 KB gzip, tải sau | `requestIdleCallback` sau khi trang vẽ xong, dừng render khi cuộn khỏi hero |
| Font | ~31 KB/weight | latin 20 KB + vietnamese 11 KB, unicode-range riêng |
| Showreel | **0 KB** | Facade: iframe chỉ nạp khi người xem bấm |

Dòng cuối là đòn bẩy lớn nhất: một embed YouTube thường kéo theo 500 KB – 1 MB
JavaScript ngay khi tải trang, dù không ai bấm play.

## Chuyển động và 3D

**Thư viện:** `three` + `@react-three/fiber` (cảnh 3D), `motion` (chữ, nút, lưới),
`lenis` (cuộn mượt). Phần còn lại vẫn là CSS `transform`/`opacity` trong `globals.css`.

**Cảnh 3D hero** — `src/components/three/`
- `hero-scene.tsx`: blob biến dạng bằng simplex noise (shader tự viết, ánh ngũ sắc ở
  viền), vành 18 khung hình 16:9 quay quanh như cuộn phim, 1.600 hạt trôi. Nghiêng theo
  chuột, lùi và xoay khi cuộn. Màu đổi theo theme sáng/tối.
- `hero-canvas.tsx`: chỉ tải three.js khi trình duyệt rảnh, nên LCP (chữ hero) không
  bị ảnh hưởng. Ra khỏi màn hình thì dừng vòng render. Máy không có WebGL thì giữ nền
  gradient CSS `.hero-glow`.
- `shaders.ts`: GLSL. Muốn đổi dáng blob: sửa `field()`; đổi màu: `PALETTE` trong scene.

**Hiệu ứng chung** — `src/components/site-fx.tsx`, gắn một lần mỗi trang công khai
- Lenis cuộn mượt; anchor tôn trọng `scroll-margin-top` (bù header dính)
- Thanh tiến độ cuộn ở mép trên
- **Một** listener `pointermove` cho cả trang: `.scene` → thẻ `.tilt` nghiêng theo chuột
  kèm ánh lóa; `.spotlight` → đèn rọi theo con trỏ. Thêm class là có hiệu ứng.

**Motion** — `src/components/motion-bits.tsx`: `SplitTitle` (tiêu đề hiện từng chữ),
`Magnetic` (nút hút theo chuột), `StaggerGrid`/`StaggerItem` (lưới hiện lần lượt).

**Khác:** showreel poster là khung ngắm máy quay (REC, timecode 25 fps chạy thật, light
leak, hạt phim) — vẫn 0 byte trình phát trước khi bấm. `PictureSlot` sinh gradient riêng
cho từng dự án từ label. Dải chạy công cụ dưới hero. Footer chung cho mọi trang.

`prefers-reduced-motion: reduce` tắt Lenis, hiệu ứng chuột, các animation CSS; cảnh 3D
vẽ một khung đứng yên; Motion chỉ còn fade.

## Cấu trúc

```
src/proxy.ts                 # định tuyến locale + kiểm chữ ký JWT trước workspace
src/lib/auth*.ts             # đọc phiên, đăng nhập/đăng xuất/thu hồi phiên
src/payload.config.ts        # Payload: collection, localization, DB
src/collections/             # Projects, Media, Users
src/modules/registry.ts      # ĐĂNG KÝ CÔNG CỤ — thêm công cụ ở đây
src/modules/<id>/            # một thư mục mỗi công cụ
src/i18n/                    # routing, request, navigation
src/messages/{vi,en}.json    # bản dịch
src/content/projects.ts      # nội dung tạm, sẽ đọc từ Payload
src/app/globals.css          # TOÀN BỘ token màu + chuyển động
src/app/[locale]/
  page.tsx                   # trang chủ
  work/[slug]/page.tsx       # case study
  workspace/[tool]/page.tsx  # MỘT route cho mọi công cụ
  login/page.tsx
src/app/(payload)/           # admin Payload, nằm ngoài [locale]
src/app/manifest.ts          # PWA — cài được lên máy, công cụ chạy offline
```

**Đổi màu cả web** thì sửa `@theme` trong `globals.css`, không sửa trong component.
Tỉ số tương phản của từng cặp màu ghi ngay trong file đó.

## Còn để trống, cần bạn điền

Những chỗ `[...]` là chỗ không có dữ liệu thật, cố tình không bịa:

- `src/messages/{vi,en}.json` → `about.p1` (đoạn giới thiệu bản thân)
- `src/content/projects.ts` → `period`, `deliverable` từng dự án
- `src/app/[locale]/work/[slug]/page.tsx` → nội dung bốn phần bối cảnh / vấn đề /
  tôi đã làm gì / kết quả — hoặc nhập thẳng trong `/admin` rồi đọc từ Payload
- Ảnh: `PictureSlot` là chỗ chờ, trong file có sẵn đoạn `next/image` đúng props
- CV: đặt file vào `public/cv.pdf` là nút "Tải CV" tự hiện (lúc build); chưa có thì nút
  là "Liên hệ làm việc", không để link chết

## Việc tiếp theo

1. **Nối trang công khai vào Payload** thay cho `src/content/projects.ts`
2. **Storage adapter + `clientUploads: true`** trước khi deploy
3. **Trang review cho client** — comment theo timecode, link có hạn. Đây là món giá trị
   nhất còn lại: vừa là công cụ, vừa gây ấn tượng với client, vừa là case study
4. **Báo giá / hoá đơn** — dựng trên cùng dữ liệu Client/Project

## Quan hệ với `portfolio-fe/`

Thư mục này là bản v2, nằm song song chứ không thay thế `portfolio-fe/`.

| | `portfolio-fe` (cũ) | `portfolio-v2` |
|---|---|---|
| Next.js | 15.5 | 16.5 |
| Đổi ngôn ngữ | cookie + `/api/set-locale` | tiền tố URL `/vi`, `/en` |
| Animation | framer-motion | CSS + Motion (lazy) + three.js tải sau |
| Admin nội dung | không có | Payload CMS v3 |
| Công cụ | không có | 4, có khung thêm tiếp |

**Một lỗi trong bản cũ nên sửa:** `src/messages/*.json` của `portfolio-fe` ghi email là
`hphann.205@gmal.com` — thiếu chữ `i` trong `gmail`. Khách bấm vào là mail không tới.
Bản này dùng `hphann.205@gmail.com`.
