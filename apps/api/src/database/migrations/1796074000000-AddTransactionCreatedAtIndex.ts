import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTransactionCreatedAtIndex1796074000000 implements MigrationInterface {
  name = 'AddTransactionCreatedAtIndex1796074000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX \`IDX_transactions_account_occurred_created_id\` ON \`transactions\` (\`accountId\`, \`occurredAt\`, \`createdAt\`, \`id\`)`,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_f22cb10346d0304a705a7fae28\` ON \`transactions\``,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX \`IDX_f22cb10346d0304a705a7fae28\` ON \`transactions\` (\`accountId\`, \`occurredAt\`, \`id\`)`,
    );
    await queryRunner.query(
      `DROP INDEX \`IDX_transactions_account_occurred_created_id\` ON \`transactions\``,
    );
  }
}
