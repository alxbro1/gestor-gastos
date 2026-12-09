import { MigrationInterface, QueryRunner } from 'typeorm';

const COMMON_CATEGORIES = [
  { name: 'Educación', type: 'EXPENSE', color: '#6366f1' },
  { name: 'Indumentaria', type: 'EXPENSE', color: '#d946ef' },
  { name: 'Hogar', type: 'EXPENSE', color: '#84cc16' },
  { name: 'Tecnología', type: 'EXPENSE', color: '#0ea5e9' },
  { name: 'Suscripciones', type: 'EXPENSE', color: '#a855f7' },
  { name: 'Mascotas', type: 'EXPENSE', color: '#eab308' },
  { name: 'Impuestos', type: 'EXPENSE', color: '#dc2626' },
  { name: 'Regalos', type: 'EXPENSE', color: '#f43f5e' },
  { name: 'Seguros', type: 'EXPENSE', color: '#14b8a6' },
  { name: 'Delivery', type: 'EXPENSE', color: '#fb923c' },
  { name: 'Inversiones', type: 'INCOME', color: '#059669' },
  { name: 'Reembolsos', type: 'INCOME', color: '#0ea5e9' },
  { name: 'Ventas', type: 'INCOME', color: '#8b5cf6' },
  { name: 'Regalos recibidos', type: 'INCOME', color: '#ec4899' },
] as const;

export class SeedCommonCategories1796074001000 implements MigrationInterface {
  name = 'SeedCommonCategories1796074001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const cat of COMMON_CATEGORIES) {
      await queryRunner.query(
        `INSERT INTO \`categories\` (\`id\`, \`accountId\`, \`name\`, \`type\`, \`color\`)
         SELECT UUID(), NULL, ?, ?, ?
         FROM DUAL
         WHERE NOT EXISTS (
           SELECT 1 FROM \`categories\`
           WHERE \`accountId\` IS NULL AND \`name\` = ? AND \`type\` = ?
         )`,
        [cat.name, cat.type, cat.color, cat.name, cat.type],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const cat of COMMON_CATEGORIES) {
      await queryRunner.query(
        `DELETE FROM \`categories\` WHERE \`accountId\` IS NULL AND \`name\` = ? AND \`type\` = ?`,
        [cat.name, cat.type],
      );
    }
  }
}
