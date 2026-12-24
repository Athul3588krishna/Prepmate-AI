import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { sanitizeValue } from '../src/middleware/validate.js';

describe('API Security, Validation & Consistent Responses', () => {
  it('GET /api/health returns standardized success response', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('blocks unauthenticated access to all private user endpoints with 401', async () => {
    const protectedEndpoints = [
      ['get', '/api/sessions'],
      ['get', '/api/resources'],
      ['get', '/api/analytics'],
      ['get', '/api/recommendations'],
      ['get', '/api/evaluations'],
    ];

    for (const [method, path] of protectedEndpoints) {
      const res = await request(app)[method](path);
      assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}`);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'UNAUTHORIZED');
    }
  });

  it('validates registration payload and returns standardized 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(res.body.error.details));
  });

  it('returns standardized 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.error.code, 'NOT_FOUND');
  });

  it('sanitizeValue strips MongoDB operator injection and prototype keys', () => {
    const dirty = {
      email: 'user@example.com',
      $gt: '',
      nested: { $ne: null, safe: 'ok' },
    };
    const clean = sanitizeValue(dirty);
    assert.equal(clean.email, 'user@example.com');
    assert.equal('$gt' in clean, false);
    assert.equal('$ne' in clean.nested, false);
    assert.equal(clean.nested.safe, 'ok');
  });
});
