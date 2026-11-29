import assert from 'node:assert/strict';
import test from 'node:test';
import { createOpenApiDocument } from '../src/docs/openapi.ts';

test('OpenAPI mendokumentasikan alur autentikasi dan endpoint audit', () => {
  const document = createOpenApiDocument('test_session');
  const auditList = document.paths['/audit-logs'];
  const auditDetail = document.paths['/audit-logs/{id}'];
  const logout = document.paths['/auth/logout'];

  assert.ok(auditList && 'get' in auditList);
  assert.ok(auditDetail && 'get' in auditDetail);
  assert.ok(logout && 'post' in logout);
  assert.equal(
    document.components.securitySchemes.sessionCookie.name,
    'test_session',
  );
  assert.deepEqual(
    auditList.get.parameters.map((parameter) => parameter.name),
    ['page', 'pageSize', 'action', 'targetTable', 'targetId', 'userId', 'from', 'to'],
  );
});
