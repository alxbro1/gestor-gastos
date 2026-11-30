import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { SplitMode, TransactionType, Currency } from '@gastos/shared';

describe('API E2E Tests', () => {
  let app: INestApplication;
  let user1Token: string;
  let user1Id: string;
  let user2Token: string;
  let user2Id: string;
  let personalAccountId: string;
  let sharedAccountId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers user 1 and user 2 and returns token and userDto', async () => {
    const timestamp = Date.now();
    const res1 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Test User 1',
        email: `test1_${timestamp}@gastos.local`,
        password: 'password123',
      })
      .expect(201);

    expect(res1.body.accessToken).toBeDefined();
    expect(res1.body.user.email).toBe(`test1_${timestamp}@gastos.local`);
    user1Token = res1.body.accessToken;
    user1Id = res1.body.user.id;

    const res2 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Test User 2',
        email: `test2_${timestamp}@gastos.local`,
        password: 'password123',
      })
      .expect(201);

    user2Token = res2.body.accessToken;
    user2Id = res2.body.user.id;
  });

  it('lists accounts and gets personal account', async () => {
    const res = await request(app.getHttpServer())
      .get('/accounts')
      .set('Authorization', `Bearer ${user1Token}`)
      .expect(200);

    expect(res.body.length).toBeGreaterThanOrEqual(1);
    expect(res.body[0].kind).toBe('PERSONAL');
    personalAccountId = res.body[0].id;
  });

  it('returns 403 when user 2 accesses user 1 personal account', async () => {
    await request(app.getHttpServer())
      .get(`/accounts/${personalAccountId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(403);
  });

  it('returns 400 when inviting someone to a PERSONAL account', async () => {
    await request(app.getHttpServer())
      .post(`/accounts/${personalAccountId}/invitations`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ email: 'test2@gastos.local' })
      .expect(400);
  });

  it('creates shared account and performs invitation flow', async () => {
    const accountRes = await request(app.getHttpServer())
      .post('/accounts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        name: 'Grupo Split',
        splitMode: SplitMode.EQUAL,
      })
      .expect(201);

    sharedAccountId = accountRes.body.id;

    const me2Res = await request(app.getHttpServer())
      .get('/me')
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);

    const inviteRes = await request(app.getHttpServer())
      .post(`/accounts/${sharedAccountId}/invitations`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ email: me2Res.body.email })
      .expect(201);

    const invitationId = inviteRes.body.id;

    const receivedRes = await request(app.getHttpServer())
      .get('/invitations?box=received')
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);

    interface RawInv {
      id: string;
    }
    expect(receivedRes.body.some((i: RawInv) => i.id === invitationId)).toBe(true);

    await request(app.getHttpServer())
      .post(`/invitations/${invitationId}/accept`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(201);

    const accountWithMembers = await request(app.getHttpServer())
      .get(`/accounts/${sharedAccountId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .expect(200);

    expect(accountWithMembers.body.members.length).toBe(2);
  });

  it('calculates equal splits and balances correctly in EQUAL account', async () => {
    await request(app.getHttpServer())
      .post(`/accounts/${sharedAccountId}/transactions`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        type: TransactionType.EXPENSE,
        description: 'Cena compartida',
        amount: 1000,
        currency: Currency.ARS,
        occurredAt: '2026-11-30',
      })
      .expect(201);

    const balancesRes = await request(app.getHttpServer())
      .get(`/accounts/${sharedAccountId}/balances`)
      .set('Authorization', `Bearer ${user1Token}`)
      .expect(200);

    interface RawMemberBalance {
      userId: string;
      balanceArsMinor: number;
    }
    const user1Balance = balancesRes.body.members.find(
      (m: RawMemberBalance) => m.userId === user1Id,
    );
    const user2Balance = balancesRes.body.members.find(
      (m: RawMemberBalance) => m.userId === user2Id,
    );

    expect(user1Balance.balanceArsMinor).toBe(50000);
    expect(user2Balance.balanceArsMinor).toBe(-50000);
  });

  it('creates USD transaction with manual rate and verifies amountArsMinor', async () => {
    const res = await request(app.getHttpServer())
      .post(`/accounts/${sharedAccountId}/transactions`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        type: TransactionType.EXPENSE,
        description: 'Gasto en USD',
        amount: 10,
        currency: Currency.USD,
        exchangeRate: 1200,
        occurredAt: '2026-11-30',
      })
      .expect(201);

    expect(res.body.amountMinor).toBe(1000);
    expect(res.body.amountArsMinor).toBe(1200000);
    expect(res.body.rateSource).toBe('manual');
  });

  it('handles cursor pagination without skipping or repeating items', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post(`/accounts/${sharedAccountId}/transactions`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          type: TransactionType.EXPENSE,
          description: `Gasto repetido ${i}`,
          amount: 100,
          currency: Currency.ARS,
          occurredAt: '2026-11-20',
        })
        .expect(201);
    }

    const page1 = await request(app.getHttpServer())
      .get(`/accounts/${sharedAccountId}/transactions?limit=3`)
      .set('Authorization', `Bearer ${user1Token}`)
      .expect(200);

    expect(page1.body.items.length).toBe(3);
    expect(page1.body.nextCursor).toBeDefined();

    const page2 = await request(app.getHttpServer())
      .get(`/accounts/${sharedAccountId}/transactions?limit=3&cursor=${page1.body.nextCursor}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .expect(200);

    interface RawItem {
      id: string;
    }
    const page1Ids = page1.body.items.map((it: RawItem) => it.id);
    const page2Ids = page2.body.items.map((it: RawItem) => it.id);

    const overlap = page1Ids.filter((id: string) => page2Ids.includes(id));
    expect(overlap.length).toBe(0);
  });
});
