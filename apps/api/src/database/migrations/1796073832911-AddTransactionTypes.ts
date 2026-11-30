import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTransactionTypes1796073832911 implements MigrationInterface {
    name = 'AddTransactionTypes1796073832911'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`categories\` CHANGE \`type\` \`type\` enum ('EXPENSE', 'INCOME', 'RECURRING_EXPENSE', 'PROJECTED_INCOME', 'DEBT_PAYABLE') NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`transactions\` CHANGE \`type\` \`type\` enum ('EXPENSE', 'INCOME', 'RECURRING_EXPENSE', 'PROJECTED_INCOME', 'DEBT_PAYABLE') NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`transactions\` CHANGE \`type\` \`type\` enum ('EXPENSE', 'INCOME') NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`categories\` CHANGE \`type\` \`type\` enum ('EXPENSE', 'INCOME') NOT NULL`);
    }

}
