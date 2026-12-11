# Web cá nhân — bản demo

Portfolio đa ngôn ngữ (vi/en), dựng theo đúng thiết kế trên canvas: nền gần đen hơi
lạnh, teal làm điểm nhấn duy nhất, mọi chuyển động chạy trên GPU.

Đây là **Phase 0–1**: trang công khai chạy được, chưa có CMS và chưa có workspace.

## Chạy thử

```bash
nvm use            # Node 20.9+ (file .nvmrc ghi 22)
npm install
npm run dev        # http://localhost:3000/vi
```

Bản build production:

```bash
npm run build && npm start
```

## Phiên bản đang dùng

| Gói | Bản |
|---|---|
| next | 16.5.1 |
| react | 19.3.1 |
| next-intl | 4.17.2 |
| tailwindcss | 4.3.5 |

**Khoá version khi deploy.** Payload v3 (Phase 2) vẫn đang vá tương thích Next liên tục,
nên đừng `npm update` bừa — nâng cấp có chủ đích sau khi xem compatibility của Payload.

## Hai điều cần biết trước

1. **`proxy.ts`, không phải `middleware.ts`.** Next.js 16 đổi tên file này. Mọi hướng dẫn
   next-intl trên mạng vẫn viết `middleware.ts` — copy nguyên sẽ không chạy.
2. **Font cần mạng lúc build.** `next/font/google` tải Be Vietnam Pro về và self-host
   lúc build, nên máy build phải vào được `fonts.googleapis.com`. Máy bạn và Vercel đều
   ổn; chỉ môi trường sandbox chặn host này. Nếu cần build hoàn toàn offline, tải file
   woff2 vào `public/fonts/` rồi đổi sang `next/font/local`.

## Ngân sách hiệu năng

Kiểm trên 4G, máy tầm trung. Số này là ràng buộc, không phải mục tiêu mong đợi.

| Chỉ số | Mục tiêu | Đã làm gì trong repo này |
|---|---|---|
| LCP (ảnh hero) | < 2,0 s | AVIF bật trong `next.config.ts`; chỉ một ảnh được `priority` |
| INP | < 200 ms | Server Component mặc định; chỉ 3 file có `"use client"` |
| CLS | < 0,1 | `aspect-ratio` trên mọi chỗ chứa ảnh (`PictureSlot`) |
| JS trang chủ | < 150 KB | Không thư viện animation; chuyển động bằng CSS |
| Font | < 90 KB | `subsets: ["vietnamese", "latin"]`, 3 weight, self-host |
| Showreel | **0 KB** | Facade: `showreel.tsx` chỉ nạp iframe khi người xem bấm |

Chỗ đáng chú ý nhất là dòng cuối. Một embed YouTube thường kéo theo 500 KB – 1 MB
JavaScript ngay khi tải trang, dù không ai bấm play.

Và `subsets: ["vietnamese", ...]` quan trọng hơn với tiếng Việt so với tiếng Anh: bộ dấu
làm số glyph phình lên, không subset thì một file font dễ vượt 150 KB.

## Chuyển động

Chỉ dùng `transform` và `opacity` — hai thuộc tính duy nhất trình duyệt đẩy hẳn sang GPU,
không gây reflow. Tất cả nằm trong `globals.css`:

- `.scene` + `.tilt` + `.lift` — thẻ dự án nghiêng 3D, ảnh bên trong nhô lên trước thẻ
- `.rise` — hero xuất hiện lệch nhịp (60/140/220ms)
- `.reveal` — hiện dần khi cuộn tới, bằng `animation-timeline: view()` thuần CSS,
  không cần Intersection Observer
- `viewTransitionName` trên ảnh bìa — ảnh dự án biến hình thành hero trang case study

`prefers-reduced-motion: reduce` tắt sạch tất cả.

## Cấu trúc

```
proxy.ts                    # định tuyến đa ngôn ngữ (Next 16)
src/i18n/                   # routing, request, navigation
src/messages/{vi,en}.json   # bản dịch
src/content/projects.ts     # nội dung dự án — Phase 2 sẽ đọc từ Payload
src/app/globals.css         # TOÀN BỘ token màu + chuyển động
src/app/[locale]/
  page.tsx                  # trang chủ
  work/page.tsx             # danh sách dự án
  work/[slug]/page.tsx      # case study
src/components/
  showreel.tsx              # client — facade pattern
  theme-toggle.tsx          # client
  locale-switch.tsx         # client
  header.tsx, project-card.tsx, picture-slot.tsx   # server
```

**Đổi màu cả web** thì sửa `@theme` trong `globals.css`, không sửa trong component.
Tỉ số tương phản của từng cặp màu ghi ngay trong file đó.

## Chưa có, theo đúng lộ trình

- **Ảnh thật.** `PictureSlot` là chỗ chờ; trong file có sẵn đoạn `next/image` đúng props.
- **Phase 2 — Payload CMS v3** + storage S3/R2 với `clientUploads: true` (Vercel chặn
  body 4.5MB nên bắt buộc).
- **Phase 3 — workspace**: auth, module registry, ⌘K, PWA.
- **Phase 4 — công cụ**: timecode → lõi Client/Project → trang review client → hoá đơn.

## Quan hệ với `portfolio-fe/`

Thư mục này là bản v2, nằm song song chứ không thay thế `portfolio-fe/`. Khác biệt chính
so với bản cũ:

| | `portfolio-fe` (cũ) | `portfolio-v2` (bản này) |
|---|---|---|
| Next.js | 15.5 | 16.5 — `middleware.ts` → `proxy.ts` |
| Định tuyến locale | cookie + `/api/set-locale` | tiền tố URL `/vi`, `/en` → hreflang, sitemap theo locale |
| Animation | framer-motion (~35–60 KB) | CSS transform/opacity (0 KB) |
| Dependency | ~45 gói | 4 gói runtime |
| Nội dung dự án | nằm trong component | `src/content/projects.ts`, tách sẵn để chuyển sang Payload |
| Token màu | `styles/globals.css` + `tailwind.config.js` | `@theme` trong Tailwind v4, ghi kèm tỉ số tương phản |

Hai điều phát hiện khi đọc `portfolio-fe/` và đã sửa ở bản này:

1. **Email sai chính tả.** `src/messages/*.json` của bản cũ ghi `hphann.205@gmal.com`
   — thiếu chữ `i` trong `gmail`. Khách bấm vào là mail không tới. Bản này dùng
   `hphann.205@gmail.com`. Nên sửa cả bản cũ nếu nó còn đang chạy.
2. **Trang resume còn trống** ("đang được phát triển"). Bản này có nút tải CV nhưng
   chưa trỏ vào file thật — cần một bản PDF, hoặc dựng CV từ cùng nguồn dữ liệu với
   trang web để không phải cập nhật hai nơi.

## Nội dung còn để trống, cần bạn điền

Những chỗ trong ngoặc vuông `[...]` là chỗ tôi không có dữ liệu thật và không muốn bịa:

- `src/messages/{vi,en}.json` → `about.p1`
- `src/content/projects.ts` → `period`, `deliverable` của từng dự án
- `src/app/[locale]/work/[slug]/page.tsx` → nội dung bốn phần bối cảnh / vấn đề /
  tôi đã làm gì / kết quả
