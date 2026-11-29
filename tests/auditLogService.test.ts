import assert from 'node:assert/strict';
import test from 'node:test';
import { AuditLogRepository } from '../src/repositories/auditLogRepository.ts';
import { AuditLogService } from '../src/services/auditLogService.ts';
import type { AuthUser } from '../src/types/user.ts';

const user: AuthUser = {
  id: 8,
  name: 'Admin Kantin',
  email: 'admin@kantin.test',
  role: 'admin',
};

test('audit login dan logout menyimpan metadata request dan hasil', async () => {
  const repository = new AuditLogRepository();
  const entries: unknown[] = [];
  repository.insert = async (entry) => {
    entries.push(entry);
  };
  const service = new AuditLogService(repository);
  const requestMetadata = {
    ip_address: '127.0.0.1',
    user_agent: 'audit-test-agent',
  };

  await service.recordLogin(user, requestMetadata);
  await service.recordLogout(user, requestMetadata);

  assert.deepEqual(entries, [
    {
      userId: user.id,
      action: 'LOGIN',
      targetTable: 'USERS',
      targetId: user.id,
      metadata: {
        role: user.role,
        ...requestMetadata,
        result: 'success',
      },
    },
    {
      userId: user.id,
      action: 'LOGOUT',
      targetTable: 'USERS',
      targetId: user.id,
      metadata: {
        role: user.role,
        ...requestMetadata,
        result: 'success',
      },
    },
  ]);
});

test('logout tetap berhasil jika insert audit gagal', async () => {
  const repository = new AuditLogRepository();
  repository.insert = async () => {
    throw new Error('simulated audit failure');
  };
  const service = new AuditLogService(repository);
  const originalConsoleError = console.error;
  console.error = () => undefined;

  try {
    await assert.doesNotReject(
      service.recordLogout(user, {
        ip_address: '127.0.0.1',
        user_agent: 'audit-test-agent',
      }),
    );
  } finally {
    console.error = originalConsoleError;
  }
});
