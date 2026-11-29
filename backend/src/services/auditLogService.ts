import type sql from 'mssql';
import type { AuditLogDto, AuditLogPageDto } from '../dtos/auditLogDto.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import {
  AuditLogRepository,
  type AuditEntry,
} from '../repositories/auditLogRepository.ts';
import type { AuditLogQuery } from '../schemas/auditLogSchema.ts';
import type { AuthUser } from '../types/user.ts';

export interface AuthAuditMetadata {
  ip_address: string | null;
  user_agent: string | null;
}

export class AuditLogService {
  constructor(
    private readonly auditLogRepository: AuditLogRepository = new AuditLogRepository(),
  ) {}

  /** Dipanggil di dalam transaksi mutasi bisnis supaya audit ikut atomik. */
  async record(
    entry: AuditEntry,
    transaction?: sql.Transaction,
  ): Promise<void> {
    await this.auditLogRepository.insert(entry, transaction);
  }

  /**
   * Login tetap berhasil walau penulisan audit gagal. Kegagalan audit tidak
   * boleh mengunci pengguna dari aplikasi.
   */
  async recordLogin(
    user: AuthUser,
    requestMetadata: AuthAuditMetadata,
  ): Promise<void> {
    await this.recordAuthEvent('LOGIN', user, requestMetadata);
  }

  async recordLogout(
    user: AuthUser,
    requestMetadata: AuthAuditMetadata,
  ): Promise<void> {
    await this.recordAuthEvent('LOGOUT', user, requestMetadata);
  }

  private async recordAuthEvent(
    action: 'LOGIN' | 'LOGOUT',
    user: AuthUser,
    requestMetadata: AuthAuditMetadata,
  ): Promise<void> {
    try {
      await this.record({
        userId: user.id,
        action,
        targetTable: 'USERS',
        targetId: user.id,
        metadata: {
          role: user.role,
          ...requestMetadata,
          result: 'success',
        },
      });
    } catch (error) {
      console.error(`Audit ${action} gagal dicatat:`, error);
    }
  }

  async getById(id: number): Promise<AuditLogDto> {
    const item = await this.auditLogRepository.findById(id);

    if (!item) {
      throw new NotFoundError(
        'AUDIT_LOG_NOT_FOUND',
        'Catatan audit tidak ditemukan.',
      );
    }

    return item;
  }

  async list(query: AuditLogQuery): Promise<AuditLogPageDto> {
    const { items, total } = await this.auditLogRepository.findPage(query);
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);

    return {
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages,
      },
    };
  }
}
