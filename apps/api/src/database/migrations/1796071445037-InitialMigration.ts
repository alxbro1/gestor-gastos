import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialMigration1796071445037 implements MigrationInterface {
    name = 'InitialMigration1796071445037'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`accounts\` (\`id\` varchar(36) NOT NULL, \`name\` varchar(100) NOT NULL, \`kind\` enum ('PERSONAL', 'SHARED') NOT NULL, \`splitMode\` enum ('NONE', 'EQUAL', 'CUSTOM') NOT NULL DEFAULT 'NONE', \`ownerId\` varchar(255) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`account_members\` (\`accountId\` varchar(255) NOT NULL, \`userId\` varchar(255) NOT NULL, \`role\` enum ('OWNER', 'MEMBER') NOT NULL DEFAULT 'MEMBER', \`sharePercent\` int NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_b346989257c5ad5f26c56c2ad9\` (\`userId\`), PRIMARY KEY (\`accountId\`, \`userId\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`users\` (\`id\` varchar(36) NOT NULL, \`email\` varchar(150) NOT NULL, \`name\` varchar(100) NOT NULL, \`passwordHash\` varchar(255) NOT NULL, \`preferredRateSource\` enum ('blue', 'oficial', 'bolsa', 'tarjeta', 'manual') NOT NULL DEFAULT 'blue', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_97672ac88f789774dd47f7c8be\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`invitations\` (\`id\` varchar(36) NOT NULL, \`accountId\` varchar(255) NOT NULL, \`inviterId\` varchar(255) NOT NULL, \`inviteeId\` varchar(255) NOT NULL, \`status\` enum ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_f486f35d305965a473eaee90fe\` (\`inviteeId\`), INDEX \`IDX_4fd1edcf4769b6b8d5084afd7d\` (\`accountId\`, \`inviteeId\`, \`status\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`categories\` (\`id\` varchar(36) NOT NULL, \`accountId\` varchar(255) NULL, \`name\` varchar(80) NOT NULL, \`type\` enum ('EXPENSE', 'INCOME') NOT NULL, \`color\` varchar(20) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`transaction_splits\` (\`transactionId\` varchar(255) NOT NULL, \`userId\` varchar(255) NOT NULL, \`amountArsMinor\` bigint NOT NULL, PRIMARY KEY (\`transactionId\`, \`userId\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`transactions\` (\`id\` varchar(36) NOT NULL, \`accountId\` varchar(255) NOT NULL, \`createdById\` varchar(255) NOT NULL, \`paidById\` varchar(255) NOT NULL, \`categoryId\` varchar(255) NULL, \`type\` enum ('EXPENSE', 'INCOME') NOT NULL, \`description\` varchar(200) NOT NULL, \`amountMinor\` bigint NOT NULL, \`currency\` enum ('ARS', 'USD') NOT NULL, \`exchangeRate\` decimal(12,4) NOT NULL DEFAULT '1.0000', \`rateSource\` enum ('blue', 'oficial', 'bolsa', 'tarjeta', 'manual') NULL, \`amountArsMinor\` bigint NOT NULL, \`occurredAt\` date NOT NULL, \`receiptKey\` varchar(255) NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`deletedAt\` datetime(6) NULL, INDEX \`IDX_f22cb10346d0304a705a7fae28\` (\`accountId\`, \`occurredAt\`, \`id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`settlements\` (\`id\` varchar(36) NOT NULL, \`accountId\` varchar(255) NOT NULL, \`fromUserId\` varchar(255) NOT NULL, \`toUserId\` varchar(255) NOT NULL, \`amountArsMinor\` bigint NOT NULL, \`settledAt\` date NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_4bb2ea17ffcca6cffbda5c0b87\` (\`accountId\`, \`settledAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`accounts\` ADD CONSTRAINT \`FK_2cb7f7a1dc3b84c8cde2b930944\` FOREIGN KEY (\`ownerId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`account_members\` ADD CONSTRAINT \`FK_6792f76f4feb6a2432de492a6b2\` FOREIGN KEY (\`accountId\`) REFERENCES \`accounts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`account_members\` ADD CONSTRAINT \`FK_b346989257c5ad5f26c56c2ad99\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`invitations\` ADD CONSTRAINT \`FK_ee84159b69a73b48c83ca488c87\` FOREIGN KEY (\`accountId\`) REFERENCES \`accounts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`invitations\` ADD CONSTRAINT \`FK_925ca5a02bf01ec03252a3050fd\` FOREIGN KEY (\`inviterId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`invitations\` ADD CONSTRAINT \`FK_f486f35d305965a473eaee90feb\` FOREIGN KEY (\`inviteeId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`categories\` ADD CONSTRAINT \`FK_81cea66ae6ded53813857cca003\` FOREIGN KEY (\`accountId\`) REFERENCES \`accounts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transaction_splits\` ADD CONSTRAINT \`FK_e26abb9a10ed9c148afe8c6e427\` FOREIGN KEY (\`transactionId\`) REFERENCES \`transactions\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transaction_splits\` ADD CONSTRAINT \`FK_6d37cea89872bc8d1a9cc9bdc0f\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_26d8aec71ae9efbe468043cd2b9\` FOREIGN KEY (\`accountId\`) REFERENCES \`accounts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_f92e2d7bf42e0f953bb1af7f9b8\` FOREIGN KEY (\`createdById\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_69ca2e30fca79d428df3324c01f\` FOREIGN KEY (\`paidById\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_86e965e74f9cc66149cf6c90f64\` FOREIGN KEY (\`categoryId\`) REFERENCES \`categories\`(\`id\`) ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`settlements\` ADD CONSTRAINT \`FK_b5f01f6ba16581c554c99df1327\` FOREIGN KEY (\`accountId\`) REFERENCES \`accounts\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`settlements\` ADD CONSTRAINT \`FK_b5281251504a2e3fb8426cdd48b\` FOREIGN KEY (\`fromUserId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`settlements\` ADD CONSTRAINT \`FK_ede91bd1c2729f7f45b603e00b2\` FOREIGN KEY (\`toUserId\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`settlements\` DROP FOREIGN KEY \`FK_ede91bd1c2729f7f45b603e00b2\``);
        await queryRunner.query(`ALTER TABLE \`settlements\` DROP FOREIGN KEY \`FK_b5281251504a2e3fb8426cdd48b\``);
        await queryRunner.query(`ALTER TABLE \`settlements\` DROP FOREIGN KEY \`FK_b5f01f6ba16581c554c99df1327\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_86e965e74f9cc66149cf6c90f64\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_69ca2e30fca79d428df3324c01f\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_f92e2d7bf42e0f953bb1af7f9b8\``);
        await queryRunner.query(`ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_26d8aec71ae9efbe468043cd2b9\``);
        await queryRunner.query(`ALTER TABLE \`transaction_splits\` DROP FOREIGN KEY \`FK_6d37cea89872bc8d1a9cc9bdc0f\``);
        await queryRunner.query(`ALTER TABLE \`transaction_splits\` DROP FOREIGN KEY \`FK_e26abb9a10ed9c148afe8c6e427\``);
        await queryRunner.query(`ALTER TABLE \`categories\` DROP FOREIGN KEY \`FK_81cea66ae6ded53813857cca003\``);
        await queryRunner.query(`ALTER TABLE \`invitations\` DROP FOREIGN KEY \`FK_f486f35d305965a473eaee90feb\``);
        await queryRunner.query(`ALTER TABLE \`invitations\` DROP FOREIGN KEY \`FK_925ca5a02bf01ec03252a3050fd\``);
        await queryRunner.query(`ALTER TABLE \`invitations\` DROP FOREIGN KEY \`FK_ee84159b69a73b48c83ca488c87\``);
        await queryRunner.query(`ALTER TABLE \`account_members\` DROP FOREIGN KEY \`FK_b346989257c5ad5f26c56c2ad99\``);
        await queryRunner.query(`ALTER TABLE \`account_members\` DROP FOREIGN KEY \`FK_6792f76f4feb6a2432de492a6b2\``);
        await queryRunner.query(`ALTER TABLE \`accounts\` DROP FOREIGN KEY \`FK_2cb7f7a1dc3b84c8cde2b930944\``);
        await queryRunner.query(`DROP INDEX \`IDX_4bb2ea17ffcca6cffbda5c0b87\` ON \`settlements\``);
        await queryRunner.query(`DROP TABLE \`settlements\``);
        await queryRunner.query(`DROP INDEX \`IDX_f22cb10346d0304a705a7fae28\` ON \`transactions\``);
        await queryRunner.query(`DROP TABLE \`transactions\``);
        await queryRunner.query(`DROP TABLE \`transaction_splits\``);
        await queryRunner.query(`DROP TABLE \`categories\``);
        await queryRunner.query(`DROP INDEX \`IDX_4fd1edcf4769b6b8d5084afd7d\` ON \`invitations\``);
        await queryRunner.query(`DROP INDEX \`IDX_f486f35d305965a473eaee90fe\` ON \`invitations\``);
        await queryRunner.query(`DROP TABLE \`invitations\``);
        await queryRunner.query(`DROP INDEX \`IDX_97672ac88f789774dd47f7c8be\` ON \`users\``);
        await queryRunner.query(`DROP TABLE \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_b346989257c5ad5f26c56c2ad9\` ON \`account_members\``);
        await queryRunner.query(`DROP TABLE \`account_members\``);
        await queryRunner.query(`DROP TABLE \`accounts\``);
    }

}
