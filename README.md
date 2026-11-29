# Sistem Review Kantinss

Proyek ini adalah pembaruan dari Tugas 4, yaitu penambahan frontend yang terhubung ke backend Sistem Review Kantin.

- Backend: Express.js
- Database: SQL Server
- Frontend: React dengan Vite
- HTTP client: Axios
- Validasi: Zod
- Dokumentasi dan uji API: Swagger

Instalasi
Jalankan `npm install` di folder `backend` dan di folder `frontend`. Perintah ini akan memasang semua dependensi yang tercantum di `package.json`, termasuk Express, Zod, Swagger, Vite, dan Axios.

Konfigurasi Environment :
Salin `.env.example` menjadi `.env` pada masing-masing folder, lalu isi sesuai lingkungan kamu.

Backend:

```
PORT=3001
DB_SERVER=localhost
DB_PORT=1433
DB_USER=<username database>
DB_PASSWORD=<password database>
DB_NAME=review_kantin
JWT_SECRET=<isi dengan string acak>
JWT_EXPIRES_IN=2h
```

Frontend:

```
VITE_API_BASE_URL=http://localhost:3001/api/v1
```

Token JWT berlaku selama 2 jam, setelah itu pengguna perlu login ulang.

Cara Menjalankan

1. Jalankan backend dengan `npm start` di folder `backend`.
2. Jalankan frontend dengan `npm run dev` di folder `frontend`.
3. Buka `http://localhost:5173` di browser.
4. Login dengan akun admin, owner, atau customer. Fitur yang bisa dipakai menyesuaikan role akun tersebut.
