process.env.NODE_ENV = 'test';
process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret-key-for-automated-integration-tests-12345';

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { closeDatabase, initDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Classified Ads REST API', () => {
  let adminToken;
  let userToken;
  let otherUserToken;
  let userId;
  let createdCategoryId;
  let createdSubcategoryId;
  let createdAdId;

  before(async () => {
    await initDatabase(':memory:');
    seedDatabase({ quiet: true });
  });

  after(() => {
    closeDatabase();
  });

  describe('System & Health', () => {
    it('GET / returns API overview', async () => {
      const res = await request(app).get('/').expect(200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.endpoints.ads, '/api/ads');
    });

    it('GET /api/health returns healthy status', async () => {
      const res = await request(app).get('/api/health').expect(200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'ok');
      assert.equal(res.body.data.database.connected, true);
    });

    it('GET /api/unknown-route returns 404 JSON error', async () => {
      const res = await request(app).get('/api/unknown-route').expect(404);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
    });

    it('Malformed JSON body returns 400 INVALID_JSON', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{bad json')
        .expect(400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'INVALID_JSON');
    });
  });

  describe('1. Authentication', () => {
    it('POST /api/auth/register creates a new user and returns JWT (ignores role escalation)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Ali Raza',
          email: 'ALI@example.com',
          password: 'Password123',
          phone: '+92-300-1112223',
          location: 'Karachi',
          role: 'admin',
        })
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.email, 'ali@example.com');
      assert.equal(res.body.data.user.role, 'user');
      assert.equal(res.body.data.user.password, undefined);
      assert.ok(res.body.data.token);

      userToken = res.body.data.token;
      userId = res.body.data.user.id;
    });

    it('POST /api/auth/register rejects duplicate email with 409', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Ali Duplicate',
          email: 'ali@example.com',
          password: 'Password123',
        })
        .expect(409);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'EMAIL_EXISTS');
    });

    it('POST /api/auth/register validates input with 400', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: '123' })
        .expect(400);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.ok(res.body.error.details.length >= 3);
    });

    it('POST /api/auth/login succeeds for seeded admin', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: env.seed.adminEmail,
          password: env.seed.adminPassword,
        })
        .expect(200);
      assert.equal(res.body.data.user.role, 'admin');
      adminToken = res.body.data.token;
    });

    it('POST /api/auth/login succeeds for second user', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: env.seed.demoUserEmail,
          password: env.seed.demoUserPassword,
        })
        .expect(200);
      otherUserToken = res.body.data.token;
    });

    it('POST /api/auth/login rejects wrong password with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ali@example.com', password: 'WrongPassword' })
        .expect(401);
      assert.equal(res.body.error.code, 'INVALID_CREDENTIALS');
    });

    it('GET /api/auth/me requires Bearer token', async () => {
      await request(app).get('/api/auth/me').expect(401);
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(res.body.data.user.email, 'ali@example.com');
    });
  });

  describe('2. Users & Profile Management', () => {
    it('GET /api/users/profile returns profile and stats', async () => {
      const res = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(res.body.data.user.id, userId);
      assert.equal(res.body.data.stats.totalAds, 0);
      assert.equal(res.body.data.stats.totalFavorites, 0);
    });

    it('PUT /api/users/profile updates profile fields', async () => {
      const res = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Ali Raza Updated',
          location: 'Lahore',
          bio: 'Tech enthusiast selling clean gadgets.',
        })
        .expect(200);
      assert.equal(res.body.data.user.name, 'Ali Raza Updated');
      assert.equal(res.body.data.user.location, 'Lahore');
    });

    it('PATCH /api/users/profile rejects empty body', async () => {
      const res = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({})
        .expect(400);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    });

    it('PUT /api/users/change-password validates current password and updates it', async () => {
      await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentPassword: 'Wrong', newPassword: 'NewPassword456' })
        .expect(400);

      await request(app)
        .put('/api/users/change-password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' })
        .expect(200);

      await request(app)
        .post('/api/auth/login')
        .send({ email: 'ali@example.com', password: 'NewPassword456' })
        .expect(200);
    });

    it('GET /api/users/:id returns public profile without private fields', async () => {
      const res = await request(app).get(`/api/users/${userId}`).expect(200);
      assert.equal(res.body.data.user.name, 'Ali Raza Updated');
      assert.equal(res.body.data.user.email, undefined);
      assert.equal(res.body.data.user.phone, undefined);
      assert.equal(res.body.data.user.password, undefined);
    });
  });

  describe('3. Categories & Subcategories', () => {
    it('GET /api/categories returns seeded categories with nested subcategories', async () => {
      const res = await request(app).get('/api/categories').expect(200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.data.length >= 6);
      assert.ok(Array.isArray(res.body.data[0].subcategories));
    });

    it('GET /api/categories/:slug works by slug', async () => {
      const res = await request(app).get('/api/categories/vehicles').expect(200);
      assert.equal(res.body.data.name, 'Vehicles');
    });

    it('POST /api/categories forbids regular user (403) and allows admin (201)', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Books & Hobbies' })
        .expect(403);

      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Books & Hobbies',
          description: 'Novels, textbooks, and hobby collectibles',
          icon: 'book',
        })
        .expect(201);

      createdCategoryId = res.body.data.id;
      assert.equal(res.body.data.slug, 'books-and-hobbies');
    });

    it('PUT /api/categories/:id updates category', async () => {
      const res = await request(app)
        .put(`/api/categories/${createdCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'Updated books and hobbies description' })
        .expect(200);
      assert.equal(res.body.data.description, 'Updated books and hobbies description');
    });

    it('Subcategory CRUD lifecycle works end-to-end', async () => {
      const createRes = await request(app)
        .post(`/api/categories/${createdCategoryId}/subcategories`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Textbooks', description: 'Academic textbooks' })
        .expect(201);
      createdSubcategoryId = createRes.body.data.id;

      const listRes = await request(app)
        .get(`/api/categories/${createdCategoryId}/subcategories`)
        .expect(200);
      assert.equal(listRes.body.data.subcategories.length, 1);

      await request(app)
        .put(`/api/categories/${createdCategoryId}/subcategories/${createdSubcategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'University Textbooks' })
        .expect(200);

      await request(app)
        .delete(`/api/categories/${createdCategoryId}/subcategories/${createdSubcategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('4. Ads CRUD & Ownership Protection', () => {
    it('POST /api/ads requires authentication', async () => {
      await request(app)
        .post('/api/ads')
        .send({ title: 'Unauthorized Ad' })
        .expect(401);
    });

    it('POST /api/ads rejects mismatched category and subcategory', async () => {
      const cats = await request(app).get('/api/categories').expect(200);
      const cat1 = cats.body.data.find((c) => c.slug === 'vehicles');
      const cat2 = cats.body.data.find((c) => c.slug === 'mobiles-and-tablets');

      const res = await request(app)
        .post('/api/ads')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Mismatched Subcategory Test Ad',
          description: 'This ad tests category and subcategory validation.',
          price: 50000,
          location: 'Karachi',
          categoryId: cat1.id,
          subcategoryId: cat2.subcategories[0].id,
        })
        .expect(400);

      assert.equal(res.body.error.code, 'SUBCATEGORY_CATEGORY_MISMATCH');
    });

    it('POST /api/ads creates a new ad successfully', async () => {
      const cats = await request(app).get('/api/categories').expect(200);
      const electronics = cats.body.data.find((c) => c.slug === 'electronics-and-computers');
      const laptops = electronics.subcategories.find((s) => s.name === 'Laptops');

      const res = await request(app)
        .post('/api/ads')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Dell XPS 15 9520 i7 16GB 1TB',
          description: 'Clean Dell XPS 15 OLED laptop with charger and original sleeve. Zero faults.',
          price: 315000,
          currency: 'PKR',
          condition: 'like_new',
          location: 'Lahore',
          images: ['https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800'],
          categoryId: electronics.id,
          subcategoryId: laptops.id,
        })
        .expect(201);

      createdAdId = res.body.data.id;
      assert.equal(res.body.data.title, 'Dell XPS 15 9520 i7 16GB 1TB');
      assert.equal(res.body.data.seller.id, userId);
    });

    it('GET /api/ads/:id returns details and increments views', async () => {
      const r1 = await request(app).get(`/api/ads/${createdAdId}`).expect(200);
      const r2 = await request(app).get(`/api/ads/${createdAdId}`).expect(200);
      assert.equal(r2.body.data.views, r1.body.data.views + 1);
    });

    it('PUT /api/ads/:id forbids non-owner (403) and allows owner (200)', async () => {
      await request(app)
        .put(`/api/ads/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ price: 100 })
        .expect(403);

      const res = await request(app)
        .put(`/api/ads/${createdAdId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ price: 299000, title: 'Dell XPS 15 9520 OLED (Price Drop)' })
        .expect(200);

      assert.equal(res.body.data.price, 299000);
    });

    it('PATCH /api/ads/:id/status updates ad status', async () => {
      const res = await request(app)
        .patch(`/api/ads/${createdAdId}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'sold' })
        .expect(200);
      assert.equal(res.body.data.status, 'sold');

      await request(app)
        .patch(`/api/ads/${createdAdId}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'active' })
        .expect(200);
    });

    it('GET /api/users/me/ads lists authenticated user ads', async () => {
      const res = await request(app)
        .get('/api/users/me/ads')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(res.body.data.length, 1);
      assert.equal(res.body.data[0].id, createdAdId);
    });
  });

  describe('5. Favorites', () => {
    it('All favorites routes require auth', async () => {
      await request(app).get('/api/favorites').expect(401);
      await request(app).post(`/api/favorites/${createdAdId}`).expect(401);
    });

    it('POST /api/favorites/:adId adds favorite and prevents duplicates', async () => {
      const addRes = await request(app)
        .post(`/api/favorites/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(201);
      assert.equal(addRes.body.data.isFavorited, true);

      const dupRes = await request(app)
        .post(`/api/favorites/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(409);
      assert.equal(dupRes.body.error.code, 'ALREADY_FAVORITED');
    });

    it('GET /api/favorites/:adId/check and GET /api/favorites return saved ads', async () => {
      const checkRes = await request(app)
        .get(`/api/favorites/${createdAdId}/check`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(200);
      assert.equal(checkRes.body.data.isFavorited, true);

      const listRes = await request(app)
        .get('/api/favorites')
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(200);
      assert.ok(listRes.body.data.some((ad) => ad.id === createdAdId));
      assert.ok(listRes.body.pagination);
    });

    it('DELETE /api/favorites/:adId removes favorite', async () => {
      await request(app)
        .delete(`/api/favorites/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(200);

      await request(app)
        .delete(`/api/favorites/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(404);
    });
  });

  describe('6. Search, Filters & Pagination', () => {
    it('GET /api/ads supports pagination metadata', async () => {
      const res = await request(app).get('/api/ads?page=1&limit=3').expect(200);
      assert.equal(res.body.data.length, 3);
      assert.equal(res.body.pagination.page, 1);
      assert.equal(res.body.pagination.limit, 3);
      assert.ok(res.body.pagination.total >= 10);
      assert.equal(res.body.pagination.hasNextPage, true);
      assert.equal(res.body.pagination.hasPrevPage, false);
    });

    it('GET /api/ads/search filters by keyword q', async () => {
      const res = await request(app).get('/api/ads/search?q=MacBook').expect(200);
      assert.ok(res.body.data.length >= 1);
      assert.ok(res.body.data.every((ad) => /macbook/i.test(ad.title + ad.description)));
    });

    it('GET /api/ads filters by category slug, location, price range, and sort', async () => {
      const res = await request(app)
        .get('/api/ads?location=Karachi&minPrice=50000&maxPrice=300000&sort=price_asc')
        .expect(200);
      assert.ok(res.body.data.length >= 1);
      for (let i = 0; i < res.body.data.length; i++) {
        const ad = res.body.data[i];
        assert.match(ad.location, /karachi/i);
        assert.ok(ad.price >= 50000 && ad.price <= 300000);
        if (i > 0) {
          assert.ok(ad.price >= res.body.data[i - 1].price);
        }
      }
    });

    it('GET /api/ads rejects minPrice > maxPrice with 400', async () => {
      await request(app).get('/api/ads?minPrice=50000&maxPrice=10000').expect(400);
    });
  });

  describe('Cleanup & Deletes', () => {
    it('DELETE /api/ads/:id forbids non-owner and allows owner', async () => {
      await request(app)
        .delete(`/api/ads/${createdAdId}`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .expect(403);

      await request(app)
        .delete(`/api/ads/${createdAdId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      await request(app).get(`/api/ads/${createdAdId}`).expect(404);
    });

    it('DELETE /api/categories/:id deletes empty category', async () => {
      await request(app)
        .delete(`/api/categories/${createdCategoryId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });
});
