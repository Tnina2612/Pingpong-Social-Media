# Pingpong - Nền tảng mạng xã hội (Beta)

[English](README.md) | **Tiếng Việt**

[![Tests](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/tests.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/tests.yml)
[![Lint and Format](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/lint-and-format.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/lint-and-format.yml)
[![Docker Build and Push](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/docker-build-and-push.yml/badge.svg)](https://github.com/Tnina2612/Pingpong-Social-Media/actions/workflows/docker-build-and-push.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)
![Python](https://img.shields.io/badge/Python-ML_worker-3776AB?logo=python&logoColor=white)

Pingpong là nền tảng mạng xã hội lai thế hệ mới, kết hợp cơ chế dòng thời gian theo thuật toán của Facebook/X với cơ chế cộng đồng gồm server và kênh thoại thời gian thực của Discord.

Được thiết kế để dễ mở rộng, Pingpong có nhắn tin thời gian thực, gọi thoại và video qua WebRTC theo kiến trúc SFU, cùng bảng tin "Dành cho bạn" (For You) do AI đề xuất, vận hành bởi một ML worker viết bằng Python và vector embedding trong Postgres.

---

## ✨ Tính năng chính

* **Đồ thị xã hội lai:** Theo dõi người dùng, gửi lời mời kết bạn hoặc tham gia các "Server" (Guild) cộng đồng riêng.
* **🤖 Bảng tin do AI đề xuất:** Công cụ gợi ý nội dung dựa trên NLP, dùng `pgvector` và SentenceTransformers để xếp hạng bài viết theo độ tương đồng cosine với sở thích của bạn.
* **💬 Nhắn tin thời gian thực:** Tin nhắn trực tiếp (DM) và trò chuyện văn bản trong kênh server tức thì, có chỉ báo đang nhập và xác nhận đã đọc, sử dụng Socket.IO.
* **🎙️ Gọi thoại & video:** Kênh âm thanh và video thời gian thực, khả năng mở rộng cao, sử dụng Mediasoup (SFU). Có nhận diện người đang nói và bật/tắt micro, camera.
* **🛡️ Vai trò & quyền hạn:** Hệ thống phân cấp vai trò dựa trên bitmask để quản trị server (tắt tiếng, cấm, quản lý kênh).
* **🔔 Thông báo thời gian thực:** Thông báo tức thì qua WebSocket cho lượt thích, bình luận, lời mời kết bạn và lượt nhắc đến.
* **🔐 Xác thực an toàn:** Xác thực bằng JWT với mã OTP gửi qua Nodemailer, kèm đăng nhập Google OAuth liền mạch.
* **👑 Bảng điều khiển quản trị:** Công cụ quản trị toàn nền tảng để kiểm duyệt nội dung, cấm người dùng và phân tích số liệu.

---

## 🛠️ Công nghệ sử dụng

### Frontend (`/client`)
* **Cốt lõi:** React 19, TypeScript, Vite 7
* **Quản lý trạng thái:** Zustand 5 (toàn cục), TanStack React Query 5 (dữ liệu từ server)
* **Định tuyến:** React Router 7
* **Giao diện & UI:** Tailwind CSS v4, Radix UI (shadcn/ui), Framer Motion
* **Thời gian thực:** Socket.IO Client, Mediasoup Client

### Backend (`/server`)
* **Cốt lõi:** NestJS 11, TypeScript, Node.js
* **Cơ sở dữ liệu:** PostgreSQL (có extension `pgvector`)
* **ORM:** Prisma
* **Bộ nhớ đệm & Pub/Sub:** Redis (ioredis)
* **Thời gian thực:** Socket.IO, Mediasoup (WebRTC SFU viết bằng C++)
* **Lưu trữ tệp:** Cloudinary

### Machine Learning Worker (`/ml-worker`)
* **Cốt lõi:** Python 3.10+, SQLAlchemy
* **AI/ML:** `sentence-transformers` (all-MiniLM-L6-v2), `networkx` (phân cụm cộng đồng Louvain)
* **Hàng đợi tác vụ:** Redis Streams

---

## 🚀 Bắt đầu

### Yêu cầu
* **Docker Engine** có plugin **Compose v2** (`docker compose`). Nên cài plugin **buildx** để build nhanh hơn nhờ bộ nhớ đệm, nhưng không bắt buộc.
* **Node.js 20+** và npm (để chạy các script ở thư mục gốc và cho công cụ của trình soạn thảo)

### Khởi động nhanh (một lệnh)

```bash
git clone https://github.com/yourusername/pingpong-social-media.git
cd pingpong-social-media
npm run dev
```

`npm run dev` chạy [`scripts/dev.sh`](scripts/dev.sh). Script này sẽ:

1. Tạo các tệp env cho môi trường phát triển còn thiếu từ các mẫu `*.example` đã có trong repo (không bao giờ ghi đè tệp đã tồn tại) và đặt `LOCAL_UID`/`LOCAL_GID` trên Linux.
2. Kiểm tra cấu hình Compose và cảnh báo nếu còn thông tin xác thực giữ chỗ (placeholder).
3. Sửa quyền sở hữu của các tệp và volume mà image cũ để lại dưới quyền root, sau đó build và khởi động mọi dịch vụ bằng Docker Compose.

Các dịch vụ khởi động theo thứ tự phụ thuộc, được đảm bảo bằng health check:

| Thứ tự | Dịch vụ | Địa chỉ | Ghi chú |
| ---: | --- | --- | --- |
| 1 | PostgreSQL (pgvector) | `localhost:5432` | Dữ liệu lưu trong volume `postgres_data` |
| 1 | Redis | `localhost:6379` | Bộ nhớ đệm, trạng thái OTP, luồng sự kiện ML |
| 2 | API (NestJS) | `http://localhost:3000/api` | Áp dụng migration rồi báo sẵn sàng tại `/api/health`; Swagger tại `/api/docs` |
| 3 | Web client (Vite) | `http://localhost:5173` | Tự tải lại khi sửa mã (hot reload) |
| 3 | ML worker (Python) | — | Đọc Redis Streams; tải model ở lần khởi động đầu tiên |

Điền các giá trị JWT, Google OAuth, mail, Cloudinary và Sentry vào các tệp vừa được tạo: `server/.env.development`, `client/src/config/.env.development` và `ml-worker/.env.development`. Thư mục mã nguồn được bind-mount nên thay đổi mã sẽ tự động được tải lại. Khi `package-lock.json` thay đổi (ví dụ sau khi pull), các container Node sẽ cài lại dependency ở lần khởi động kế tiếp.

Nếu client WebRTC kết nối từ thiết bị khác, hãy đặt `MEDIASOUP_ANNOUNCED_IP` trong tệp `.env.development` ở thư mục gốc thành địa chỉ IP mà thiết bị đó dùng để truy cập máy chạy Docker.

### Lệnh thường dùng

| Lệnh | Chức năng |
| --- | --- |
| `npm run dev` | Build và khởi động toàn bộ hệ thống ở chế độ foreground (Ctrl+C để dừng) |
| `npm run dev:detach` | Như trên, nhưng chạy nền |
| `npm run dev:logs` / `npm run dev:ps` | Theo dõi log / xem trạng thái dịch vụ |
| `npm run dev:stop` / `npm run dev:down` | Dừng container / xóa container (volume được giữ lại) |
| `npm run db:migrate` | Tạo và áp dụng Prisma migration bên trong container API |
| `npm run db:backup -- --dev` | Ghi bản dump cơ sở dữ liệu đã được kiểm tra vào `backups/` |
| `npm run install:all` | Cài dependency cho thư mục gốc, server và client trên máy (cho công cụ soạn thảo, build cục bộ) |
| `npm run check` | Lint, kiểm tra định dạng, build server và client, chạy test của server |
| `npm run prod:check` / `npm run prod` | Kiểm tra / khởi động hệ thống production (xem bên dưới) |

### Triển khai production bằng Docker

Hệ thống production pull các image ứng dụng bất biến do GitHub Actions phát hành, phục vụ bundle Vite qua Caddy và Nginx chạy không cần quyền root, chạy migration cơ sở dữ liệu bằng một image chạy một lần, và không mở cổng PostgreSQL hay Redis ra máy chủ. Caddy tự động lấy và gia hạn chứng chỉ TLS công khai, đồng thời thêm HSTS; Nginx thêm Content-Security-Policy và các header bảo mật khác.

```bash
npm run prod:check   # tạo/kiểm tra ba tệp .env.production mà không khởi động dịch vụ nào
npm run prod         # pull các image phát hành và khởi động hệ thống
```

Script production buộc các tệp env có quyền `600`, không bao giờ ghi đè nội dung của chúng, từ chối thông tin xác thực giữ chỗ và địa chỉ mẫu, yêu cầu image tag bất biến dạng `sha-*`, kiểm tra cấu hình Compose, pull các image phát hành và khởi động hệ thống production ở chế độ nền. Bản thân API cũng từ chối khởi động trong production nếu secret bị thiếu, vẫn là giá trị giữ chỗ hoặc quá yếu.

Đặt `APP_DOMAIN` thành một tên miền công khai có bản ghi DNS A trỏ đến IP công khai cố định (reserved) của máy chủ. Chỉ Caddy mở cổng 80 và 443; Nginx chuyển tiếp `/api` và Socket.IO đến dịch vụ backend nội bộ. Các giá trị `VITE_*` công khai được workflow build image nhúng vào từ các biến (variables) của repository GitHub và ai cũng xem được trong trình duyệt; tuyệt đối không đặt secret vào đó.

Xem [hướng dẫn triển khai trên cloud VM](docs/deployment.md) (tiếng Anh) để thiết lập AWS EC2 và Oracle Cloud, DNS, quy tắc tường lửa, phát hành, kiểm tra, sao lưu và rollback, và [báo cáo đánh giá mức độ sẵn sàng cho production](docs/production-readiness.md) (tiếng Anh) để xem danh sách việc cần làm trước khi ra mắt và các hạn chế đã biết.

### Chạy dịch vụ không dùng Docker (tùy chọn)

Tự khởi động PostgreSQL (có `pgvector`) và Redis, sau đó:

```bash
# API
cd server
npm install
cp .env.development.example .env.development   # trỏ DATABASE_URL/REDIS_* tới dịch vụ của bạn
npx prisma migrate deploy
npx prisma generate
npm run start:dev:docker                        # NestJS ở chế độ watch

# Web client (mở terminal mới)
cd client
npm install
cp src/config/.env.development.example src/config/.env.development
npm run dev

# ML worker (mở terminal mới)
cd ml-worker
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python worker.py
```

---

## 🌱 Tạo dữ liệu mẫu (dữ liệu tổng hợp)

Để thử nghiệm nền tảng với bộ dữ liệu phong phú và sát thực tế, Pingpong có quy trình nạp dữ liệu gồm hai bước:

1. **Nạp dữ liệu thu thập (bộ dữ liệu nền):**
   Nạp vào cơ sở dữ liệu hơn 10.000 bài viết thực tế đã được phân loại.
   ```bash
   cd ml-worker
   source .venv/bin/activate
   # Đảm bảo đã đặt SQLALCHEMY_DB_URL trong ml-worker/.env.development
   python seed_data.py
   ```

2. **Tạo đồ thị xã hội tổng hợp:**
   Tạo người dùng, quan hệ bạn bè, bình luận lồng nhau, lượt thích và tin nhắn trực tiếp dựa trên bộ dữ liệu nền.
   ```bash
   cd server
   npx tsx prisma/seed-synthetic.ts
   ```

3. **Nạp bài viết theo chủ đề (cho gợi ý bảng tin):**
   Thêm 40 tài khoản mẫu và khoảng 50 bài viết gốc cho mỗi danh mục, kèm danh mục, vector nhúng, lượt thích, bình luận và quan hệ bạn bè, để gợi ý theo chủ đề hoạt động ngay sau khi người dùng chọn sở thích. Có thể chạy lại an toàn; `--reset` chỉ xóa những gì script đã thêm.
   ```bash
   docker exec pingpong_ml_worker python seed_topic_posts.py
   # hoặc trong thư mục ml-worker với virtualenv đã kích hoạt, ví dụ để có nhiều bài hơn:
   python seed_topic_posts.py --per-category 80
   ```

4. **Nạp bài viết có ảnh (Openverse, Bluesky, Mastodon, Reddit, DEV):**
   Thu thập bài viết có ảnh cho mọi danh mục vào `ml-worker/seed-data/image-posts.json`, kèm tên, handle, trang cá nhân và URL ảnh đại diện của tác giả gốc, rồi nạp chúng thành bài viết của các tài khoản mẫu ở bước 3, có ghi nguồn và liên kết đến bài gốc. Trước khi nạp, script chạy các mô hình kiểm duyệt của worker. Reddit cần `REDDIT_CLIENT_ID` và `REDDIT_CLIENT_SECRET`. Có thể chạy lại an toàn; `seed --reset` chỉ xóa những gì script đã thêm.
   ```bash
   docker exec pingpong_ml_worker python seed_image_posts.py crawl --platforms bluesky,mastodon,devto --per-category 30
   docker exec pingpong_ml_worker python seed_image_posts.py seed
   ```

---

## 📁 Cấu trúc repository

```text
pingpong-social-media/
├── client/                 # Frontend React 19
│   ├── src/
│   │   ├── components/     # Component UI dùng lại được
│   │   ├── hooks/          # Hook React & Zustand tự viết
│   │   ├── pages/          # Component cấp route
│   │   ├── services/       # API client dùng Axios
│   │   └── utils/          # Tiện ích Mediasoup & WebRTC
├── server/                 # Backend NestJS
│   ├── prisma/             # Schema cơ sở dữ liệu và seeder
│   ├── src/
│   │   ├── auth/           # Logic JWT, OTP và OAuth
│   │   ├── mediasoup/      # Gateway WebRTC SFU
│   │   ├── signaling/      # WebSocket thời gian thực
│   │   └── feed/           # Logic ML và tìm kiếm vector
├── ml-worker/              # Microservice AI/ML bằng Python
├── deploy/                 # Cấu hình edge cho Caddy
├── scripts/                # Khởi động dev/prod, sao lưu và khôi phục cơ sở dữ liệu
└── docs/                   # Hướng dẫn triển khai, đánh giá sẵn sàng, rà soát pháp lý
```

---

## 📝 Giấy phép
Dự án này là mã nguồn mở, phát hành theo [Giấy phép MIT](LICENSE).
