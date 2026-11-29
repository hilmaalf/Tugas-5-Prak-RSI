export function createOpenApiDocument(authCookieName: string) {
  const successEnvelope = {
    type: 'object',
    required: ['status', 'data'],
    properties: {
      status: { type: 'string', enum: ['success'] },
      message: { type: 'string' },
      data: {},
    },
  };

  const errorEnvelope = {
    type: 'object',
    required: ['status', 'code', 'message'],
    properties: {
      status: { type: 'string', enum: ['fail', 'error'] },
      code: { type: 'string' },
      message: { type: 'string' },
      errors: {
        type: 'array',
        items: {
          type: 'object',
          required: ['field', 'message'],
          properties: {
            field: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
      requestId: { type: 'string', format: 'uuid' },
    },
  };

  return {
    openapi: '3.0.3',
    info: {
      title: 'MaemBolo API',
      version: '1.0.0',
      description:
        'Dokumentasi API backend praktikum. Untuk endpoint admin, login dahulu agar cookie sesi tersimpan, lalu gunakan Try it out.',
    },
    servers: [{ url: '/api', description: 'API lokal' }],
    tags: [
      { name: 'Auth', description: 'Registrasi dan sesi pengguna' },
      { name: 'Audit', description: 'Riwayat audit yang hanya dapat dibaca admin' },
      { name: 'Menu', description: 'Katalog dan pengelolaan menu' },
      { name: 'Orders', description: 'Pembuatan dan pengelolaan pesanan' },
      { name: 'Stalls', description: 'Katalog warung' },
      { name: 'Health', description: 'Status backend dan database' },
    ],
    components: {
      securitySchemes: {
        sessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: authCookieName,
          description:
            'Cookie HttpOnly yang otomatis diterima setelah POST /auth/login berhasil.',
        },
      },
      schemas: {
        SuccessEnvelope: successEnvelope,
        ErrorEnvelope: errorEnvelope,
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', maxLength: 150 },
            password: { type: 'string', minLength: 8, maxLength: 72 },
          },
        },
        RegisterInput: {
          type: 'object',
          required: ['name', 'email', 'password', 'confirmPassword'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 100 },
            email: { type: 'string', format: 'email', maxLength: 150 },
            password: {
              type: 'string',
              minLength: 8,
              maxLength: 72,
              description: 'Wajib mengandung huruf dan angka.',
            },
            confirmPassword: { type: 'string', minLength: 1 },
          },
        },
        AuditLog: {
          type: 'object',
          required: [
            'id',
            'userId',
            'userName',
            'userEmail',
            'action',
            'targetTable',
            'targetId',
            'metadata',
            'createdAt',
          ],
          properties: {
            id: { type: 'integer' },
            userId: { type: 'integer', nullable: true },
            userName: { type: 'string', nullable: true },
            userEmail: { type: 'string', nullable: true },
            action: { type: 'string' },
            targetTable: { type: 'string' },
            targetId: { type: 'integer', nullable: true },
            metadata: {
              type: 'object',
              nullable: true,
              additionalProperties: true,
              description:
                'Untuk LOGIN/LOGOUT memuat role, ip_address, user_agent, dan result.',
            },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuditLogPage: {
          type: 'object',
          required: ['items', 'pagination'],
          properties: {
            items: {
              type: 'array',
              items: { $ref: '#/components/schemas/AuditLog' },
            },
            pagination: {
              type: 'object',
              required: ['page', 'pageSize', 'total', 'totalPages'],
              properties: {
                page: { type: 'integer' },
                pageSize: { type: 'integer' },
                total: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            },
          },
        },
        MenuInput: {
          type: 'object',
          required: ['stallId', 'name', 'category', 'price'],
          properties: {
            stallId: { type: 'integer', minimum: 1 },
            name: { type: 'string', minLength: 2, maxLength: 100 },
            category: { type: 'string', enum: ['makanan', 'minuman', 'camilan'] },
            price: { type: 'integer', minimum: 1, maximum: 1000000 },
            description: { type: 'string', maxLength: 255 },
            isAvailable: { type: 'boolean', default: true },
          },
        },
        CreateOrderInput: {
          type: 'object',
          required: ['customerName', 'phone', 'paymentMethod', 'items'],
          properties: {
            customerName: { type: 'string', minLength: 2, maxLength: 80 },
            phone: { type: 'string', minLength: 9, maxLength: 20 },
            paymentMethod: { type: 'string', enum: ['cash', 'qris', 'transfer'] },
            note: { type: 'string', maxLength: 200 },
            items: {
              type: 'array',
              minItems: 1,
              maxItems: 20,
              items: {
                type: 'object',
                required: ['menuId', 'quantity'],
                properties: {
                  menuId: { type: 'integer', minimum: 1 },
                  quantity: { type: 'integer', minimum: 1, maximum: 20 },
                },
              },
            },
          },
        },
      },
      parameters: {
        EntityId: {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'integer', minimum: 1 },
        },
      },
      responses: {
        ValidationError: {
          description: 'Parameter atau body tidak valid.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorEnvelope' },
            },
          },
        },
        Unauthorized: {
          description: 'Sesi login tidak valid atau tidak tersedia.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorEnvelope' },
            },
          },
        },
        Forbidden: {
          description: 'Role pengguna tidak memiliki akses.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorEnvelope' },
            },
          },
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Memeriksa koneksi backend dan database',
          servers: [{ url: '/' }],
          responses: {
            '200': {
              description: 'Backend dan database terhubung.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SuccessEnvelope' },
                },
              },
            },
            '500': {
              description: 'Database tidak dapat diakses.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorEnvelope' },
                },
              },
            },
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Mendaftarkan akun customer',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RegisterInput' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Akun berhasil dibuat.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SuccessEnvelope' },
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '409': {
              description: 'Email sudah terdaftar.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorEnvelope' },
                },
              },
            },
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login dan mencatat audit LOGIN',
          description:
            'Jika berhasil, server mengirim cookie sesi dan mencatat user ID, role, IP, user-agent, serta result. Data password tidak dicatat.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginInput' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Login berhasil dan cookie sesi dipasang.',
              headers: {
                'Set-Cookie': {
                  description: 'Cookie sesi HttpOnly.',
                  schema: { type: 'string' },
                },
              },
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SuccessEnvelope' },
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': {
              description: 'Email atau password salah.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorEnvelope' },
                },
              },
            },
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Membaca pengguna pada sesi aktif',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': {
              description: 'Informasi pengguna aktif.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SuccessEnvelope' },
                },
              },
            },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Logout dan mencatat audit LOGOUT',
          description:
            'Membutuhkan sesi aktif. Audit berisi role, IP, user-agent, dan result; kegagalan audit tidak menggagalkan logout.',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': {
              description: 'Logout berhasil dan cookie sesi dihapus.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SuccessEnvelope' },
                },
              },
            },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/audit-logs': {
        get: {
          tags: ['Audit'],
          summary: 'Membaca daftar audit dengan filter dan pagination',
          description:
            'Admin-only. Semua filter digabungkan dengan AND. Hasil diurutkan created_at DESC lalu id DESC.',
          security: [{ sessionCookie: [] }],
          parameters: [
            {
              name: 'page',
              in: 'query',
              schema: { type: 'integer', minimum: 1, default: 1 },
            },
            {
              name: 'pageSize',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            },
            {
              name: 'action',
              in: 'query',
              schema: { type: 'string', maxLength: 50 },
            },
            {
              name: 'targetTable',
              in: 'query',
              schema: { type: 'string', maxLength: 50 },
            },
            {
              name: 'targetId',
              in: 'query',
              schema: { type: 'integer', minimum: 1 },
            },
            {
              name: 'userId',
              in: 'query',
              schema: { type: 'integer', minimum: 1 },
            },
            {
              name: 'from',
              in: 'query',
              description: 'Tanggal awal inklusif, format YYYY-MM-DD.',
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'to',
              in: 'query',
              description: 'Tanggal akhir inklusif, format YYYY-MM-DD.',
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            '200': {
              description: 'Daftar audit dan informasi pagination.',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/SuccessEnvelope' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/AuditLogPage' },
                        },
                      },
                    ],
                  },
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/audit-logs/{id}': {
        get: {
          tags: ['Audit'],
          summary: 'Membaca detail satu catatan audit',
          description: 'Admin-only. userName dan userEmail diambil dari tabel USERS.',
          security: [{ sessionCookie: [] }],
          parameters: [{ $ref: '#/components/parameters/EntityId' }],
          responses: {
            '200': {
              description: 'Detail satu catatan audit.',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/SuccessEnvelope' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/AuditLog' },
                        },
                      },
                    ],
                  },
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': {
              description: 'Catatan audit tidak ditemukan.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ErrorEnvelope' },
                },
              },
            },
          },
        },
      },
      '/stalls': {
        get: {
          tags: ['Stalls'],
          summary: 'Membaca katalog warung',
          responses: {
            '200': { description: 'Daftar warung.' },
          },
        },
      },
      '/stalls/mine': {
        get: {
          tags: ['Stalls'],
          summary: 'Membaca warung milik owner aktif',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': { description: 'Daftar warung milik owner.' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/menu': {
        get: {
          tags: ['Menu'],
          summary: 'Membaca katalog menu',
          responses: {
            '200': { description: 'Daftar menu.' },
          },
        },
        post: {
          tags: ['Menu'],
          summary: 'Membuat menu (owner)',
          security: [{ sessionCookie: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MenuInput' },
              },
            },
          },
          responses: {
            '201': { description: 'Menu berhasil dibuat dan diaudit.' },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/menu/{id}': {
        parameters: [{ $ref: '#/components/parameters/EntityId' }],
        get: {
          tags: ['Menu'],
          summary: 'Membaca satu menu',
          responses: {
            '200': { description: 'Detail menu.' },
            '404': { description: 'Menu tidak ditemukan.' },
          },
        },
        put: {
          tags: ['Menu'],
          summary: 'Memperbarui menu (owner)',
          security: [{ sessionCookie: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/MenuInput' },
              },
            },
          },
          responses: {
            '200': { description: 'Menu berhasil diperbarui dan diaudit.' },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Menu tidak ditemukan.' },
          },
        },
        delete: {
          tags: ['Menu'],
          summary: 'Menghapus menu (owner)',
          security: [{ sessionCookie: [] }],
          responses: {
            '204': { description: 'Menu berhasil dihapus dan diaudit.' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Menu tidak ditemukan.' },
          },
        },
      },
      '/orders': {
        get: {
          tags: ['Orders'],
          summary: 'Admin membaca semua pesanan',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': { description: 'Daftar pesanan.' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
        post: {
          tags: ['Orders'],
          summary: 'Customer membuat pesanan',
          description: 'Pembuatan pesanan dan audit terjadi dalam satu transaksi.',
          security: [{ sessionCookie: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/CreateOrderInput' },
              },
            },
          },
          responses: {
            '201': { description: 'Pesanan berhasil dibuat dan diaudit.' },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/orders/mine': {
        get: {
          tags: ['Orders'],
          summary: 'Owner membaca tiket pesanan warungnya',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': { description: 'Daftar tiket pesanan owner.' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/orders/{id}': {
        parameters: [{ $ref: '#/components/parameters/EntityId' }],
        get: {
          tags: ['Orders'],
          summary: 'Admin membaca detail pesanan',
          security: [{ sessionCookie: [] }],
          responses: {
            '200': { description: 'Detail pesanan beserta item.' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Pesanan tidak ditemukan.' },
          },
        },
      },
      '/orders/{id}/status': {
        patch: {
          tags: ['Orders'],
          summary: 'Admin memperbarui status pesanan',
          description: 'Perubahan status dan audit terjadi dalam satu transaksi.',
          security: [{ sessionCookie: [] }],
          parameters: [{ $ref: '#/components/parameters/EntityId' }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['completed', 'cancelled'] },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Status pesanan berhasil diperbarui dan diaudit.' },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Pesanan tidak ditemukan.' },
          },
        },
      },
    },
  };
}
