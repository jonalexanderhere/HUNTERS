import 'dotenv/config';
import { prisma } from '../server/prisma.js';
import { hashPassword } from '../server/security.js';

interface SeedOperator {
  id: string;
  callsign: 'GHZR' | 'Vroo' | 'Wony';
  email: string;
  positionTier: 'Leader' | 'Management';
  role: string;
  envVar: string;
}

const OPERATORS: SeedOperator[] = [
  {
    id: 'OP-GHZR',
    callsign: 'GHZR',
    email: 'ghzr@hunters.sec',
    positionTier: 'Leader',
    role: 'Team Leader · Full Scope & Server Governance',
    envVar: 'GHZR_INIT_PASS',
  },
  {
    id: 'OP-VROO',
    callsign: 'Vroo',
    email: 'vroo@hunters.sec',
    positionTier: 'Management',
    role: 'Hunter · Auth Architecture & Business Logic',
    envVar: 'VROO_INIT_PASS',
  },
  {
    id: 'OP-WONY',
    callsign: 'Wony',
    email: 'wony@hunters.sec',
    positionTier: 'Management',
    role: 'Hunter · Attack Surface, Client & Cloud',
    envVar: 'WONY_INIT_PASS',
  },
];

async function main() {
  for (const op of OPERATORS) {
    const plain = process.env[op.envVar]?.trim();
    if (!plain || plain.length < 16) {
      throw new Error(
        `Missing or weak ${op.envVar} in .env (must be at least 16 characters).`
      );
    }

    const passwordHash = hashPassword(plain);

    await prisma.operator.upsert({
      where: { callsign: op.callsign },
      update: {
        email: op.email,
        positionTier: op.positionTier,
        role: op.role,
        passwordHash,
        failedLoginCount: 0,
        lockedUntil: null,
      },
      create: {
        id: op.id,
        callsign: op.callsign,
        email: op.email,
        positionTier: op.positionTier,
        role: op.role,
        passwordHash,
      },
    });

    console.log(`Seeded operator ${op.callsign} (${op.positionTier}) with scrypt hash.`);
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
