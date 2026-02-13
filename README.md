# 🚀 Sistem Chat Microservices — Technical Test

Author: Ari Abdurrahman Ghufron  
Stack: NestJS + Bun + Prisma + PostgreSQL + Redis + RabbitMQ + GraphQL Gateway

---

# 🧱 Gambaran Arsitektur

Proyek ini mengimplementasikan modul chat berbasis microservices sesuai requirement:

- API TIDAK menulis langsung ke database
- Pesan dipublish ke message queue
- Worker mengonsumsi queue lalu menulis ke PostgreSQL
- Redis digunakan untuk menjaga urutan pesan (sequence)
- Idempotensi dijamin di sisi consumer
- Mendukung Dead Letter Queue (DLQ)
- GraphQL Gateway sebagai single entry point

---

# 🏗 Layanan (Services)

## 1️⃣ API Gateway (Port 3000)

Entry point GraphQL tunggal.  
Mendelegasikan request ke:

- Auth Service
- Chat Service

---

## 2️⃣ Auth Service (Port 3001)

Fitur:

- Register
- Login
- Validasi JWT

Database: auth_db

---

## 3️⃣ Chat Service (Port 3002)

Fitur:

- sendMessage → publish ke RabbitMQ
- listChats
- roomMessages
- Redis INCR untuk urutan pesan

Chat Service TIDAK melakukan insert langsung ke database.

---

## 4️⃣ Chat Worker

Fungsi:

- Mengonsumsi RabbitMQ
- Insert ke PostgreSQL
- Menegakkan idempotensi melalui unique idempotencyKey
- ACK saat sukses
- Kirim ke DLQ saat gagal

Database: chat_db

---

# 📦 Infrastruktur

Service Docker:

- PostgreSQL
- Redis
- RabbitMQ (dengan management UI)

Menjalankan infrastruktur:

docker compose up -d

RabbitMQ UI:
http://localhost:15672  
username: guest  
password: guest

---

# 🔁 Alur Pesan (Message Flow)

Client  
→ API Gateway  
→ Chat Service  
→ RabbitMQ Exchange  
→ Queue  
→ Worker  
→ PostgreSQL

---

# 🧠 Idempotensi

Field idempotencyKey bersifat unique di database.

Jika event duplikat:

- Prisma melempar error P2002
- Worker tetap ACK tanpa insert ulang

Jaminan:

- At-least-once delivery
- Tidak ada duplikasi data

---

# 💀 Dead Letter Queue (DLQ)

Konfigurasi:

Queue utama: chat.message.created  
DLX: chat.dlx  
DLQ: chat.message.created.dlq

Jika worker gagal memproses:
Pesan akan masuk ke DLQ.

---

# 🧪 Cara Menjalankan

## 1️⃣ Jalankan Infrastruktur

docker compose up -d

## 2️⃣ Jalankan Services (Buka 4 terminal)

bunx nest start auth-service --watch  
bunx nest start chat-service --watch  
bunx nest start chat-worker --watch  
bunx nest start api-gateway --watch

---

# 🧪 Cara Testing (Melalui Gateway)

Buka:
http://localhost:3000/graphql

---

## Register

mutation {
register(email: "ari@test.com", password: "123456") {
id
email
}
}

---

## Login

mutation {
login(email: "ari@test.com", password: "123456") {
accessToken
}
}

Gunakan header:

Authorization: Bearer <token>

---

## Kirim Pesan

mutation {
sendMessage(
roomId: "ROOM_ID"
content: "Halo Dunia"
attachmentUrl: null
idempotencyKey: "msg-1"
) {
accepted
messageId
sequence
}
}

---

## Ambil Pesan

query {
roomMessages(roomId: "ROOM_ID", limit: 20) {
id
content
sequence
}
}

---

# 🏁 Keunggulan Teknis

✔ Arsitektur microservices  
✔ GraphQL Gateway  
✔ Event-driven asynchronous  
✔ Consumer idempotent  
✔ DLQ  
✔ Redis untuk ordering  
✔ Pemisahan tanggung jawab yang jelas

---

# 📊 Pertimbangan Produksi

- Tambah WebSocket subscription
- Tambah rate limiting
- Tambah refresh token
- Tambah health check endpoint
- Tambah logging terpusat
- Tambah monitoring (Prometheus / Grafana)

---

# 🧠 Case 5 – Diskusi Arsitektur

## 1️⃣ Mengapa API tidak langsung menulis ke database?

- Mengurangi coupling
- Menghindari blocking akibat latency database
- Mengisolasi kegagalan
- Mendukung retry
- Lebih scalable

Desain asynchronous lebih tangguh dan fleksibel.

---

## 2️⃣ Trade-off Async vs Sync

### Async (yang digunakan)

Kelebihan:

- Lebih resilien
- Mudah diskalakan
- Mendukung retry & DLQ
- Tidak membebani API

Kekurangan:

- Eventual consistency
- Arsitektur lebih kompleks

### Sync

Kelebihan:

- Lebih sederhana
- Konsistensi kuat

Kekurangan:

- Rentan terhadap latency DB
- Risiko cascading failure
- Lebih sulit scaling

Untuk sistem chat, async lebih tepat.

---

## 3️⃣ Jika Terjadi Gangguan

### 🔴 Message Queue Down

- API sebaiknya fail fast
- Monitoring memberi alert
- Tidak ada kehilangan data jika durable queue

Mitigasi:

- Health check
- Circuit breaker
- Monitoring

---

### 🔴 Database Lambat

- Worker melambat
- Queue backlog meningkat

Mitigasi:

- Optimasi query & index
- Tambah worker
- Tuning connection pool

---

## 4️⃣ Jika Tim Kecil, Apa yang Tidak Akan Didelegasikan?

- Desain arsitektur
- Strategi idempotensi
- Strategi ordering
- Kebijakan DLQ
- Strategi penanganan kegagalan

Karena ini keputusan fundamental sistem.

---

## 5️⃣ Dead Letter Queue

Pesan masuk DLQ ketika:

- Retry melebihi batas
- Payload tidak valid
- Pelanggaran constraint
- Error tidak terduga

Monitoring:

- Tim DevOps / On-call

Tindakan:

- Analisa payload
- Perbaiki root cause
- Replay atau discard

---

## 6️⃣ Strategi Ordering

Menggunakan Redis INCR per room.

Tidak menggunakan global ordering karena:

- Tidak scalable
- Bottleneck tinggi
- Tidak diperlukan dalam domain chat

---

## 7️⃣ Skenario Ekstrem

### 🔴 Database Down 5 Menit

- Worker retry
- Tidak ada kehilangan data
- Pesan tetap di queue

### 🔴 Backlog 1 Juta Pesan

- Latency meningkat
- Perlu scaling worker

### 🔴 Worker Crash

- Pesan di-requeue
- Idempotensi mencegah duplikasi

---

# 🎯 Kesimpulan

Implementasi ini memenuhi:

Case 1: Arsitektur microservices + Gateway  
Case 2: Sistem chat berbasis queue asynchronous  
Case 3: Idempotensi & ordering  
Case 4: Event handling production-ready  
Case 5: Diskusi arsitektur dan skenario kegagalan

Sistem dirancang dengan fokus pada:

- Keandalan
- Skalabilitas
- Fault tolerance
- Kejelasan operasional
