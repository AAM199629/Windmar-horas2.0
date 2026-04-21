/**
 * Windmar Command Puerto Rico — Prisma Seed
 *
 * Produces realistic PR data:
 *   - 2 teams (Equipo Norte, Equipo Sur)
 *   - 8 consultants + 2 sales assists
 *   - 37 deals across all stages (April & March 2026)
 *   - Connected leads
 *   - Estimated commission records for won deals
 *
 * Top rep target: ~6 deals, ~32 kW, ~$184k revenue
 */

import { PrismaClient } from "@prisma/client";

// Use direct connection for seeding — avoids PgBouncer enum casting issues
const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DIRECT_URL } },
});

// ─── Commission calc (mirrors SQL trigger logic) ──────────────────────────────

function calcSolarCommission(kw: number, batteries: number): number {
  const watts = kw * 1000;
  const rate = kw <= 8 ? 0.60 : kw <= 12 ? 0.55 : 0.50;
  return Math.round((watts * rate + batteries * 500) * 100) / 100;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function d(isoDate: string): Date {
  return new Date(isoDate);
}

function pad(n: number): string {
  return String(n).padStart(3, "0");
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱  Seeding Windmar Command PR database…");

  // ── Teams ─────────────────────────────────────────────────────────────────

  const teamNorte = await prisma.team.upsert({
    where: { id: "team_norte" },
    update: {},
    create: {
      id:     "team_norte",
      name:   "Equipo Norte",
      region: "PR",
    },
  });

  const teamSur = await prisma.team.upsert({
    where: { id: "team_sur" },
    update: {},
    create: {
      id:     "team_sur",
      name:   "Equipo Sur",
      region: "PR",
    },
  });

  console.log(`  ✓ Teams: ${teamNorte.name}, ${teamSur.name}`);

  // ── Users — branch manager ────────────────────────────────────────────────

  const manager = await prisma.user.upsert({
    where: { zohoId: "zoho_mgr_001" },
    update: {},
    create: {
      id:       "user_mgr_001",
      zohoId:   "zoho_mgr_001",
      email:    "carlos.rivas@windmarhome.com",
      name:     "Carlos Rivas",
      phone:    "787-555-0100",
      role:     "branch_manager",
      isActive: true,
    },
  });

  // ── Users — team leaders ──────────────────────────────────────────────────

  const leaderNorte = await prisma.user.upsert({
    where: { zohoId: "zoho_tl_norte" },
    update: {},
    create: {
      id:        "user_tl_norte",
      zohoId:    "zoho_tl_norte",
      email:     "miguel.torres@windmarhome.com",
      name:      "Miguel Torres",
      phone:     "787-555-0101",
      role:      "team_leader",
      teamId:    teamNorte.id,
      managerId: manager.id,
      isActive:  true,
    },
  });

  const leaderSur = await prisma.user.upsert({
    where: { zohoId: "zoho_tl_sur" },
    update: {},
    create: {
      id:        "user_tl_sur",
      zohoId:    "zoho_tl_sur",
      email:     "sofia.delgado@windmarhome.com",
      name:      "Sofía Delgado",
      phone:     "939-555-0102",
      role:      "team_leader",
      teamId:    teamSur.id,
      managerId: manager.id,
      isActive:  true,
    },
  });

  // ── Users — consultants (Norte) ───────────────────────────────────────────

  const consultants = await Promise.all([
    prisma.user.upsert({
      where: { zohoId: "zoho_con_001" },
      update: {},
      create: {
        id:        "user_con_001",
        zohoId:    "zoho_con_001",
        email:     "javier.santiago@windmarhome.com",
        name:      "Javier Santiago",
        phone:     "787-555-0201",
        role:      "consultant",
        teamId:    teamNorte.id,
        managerId: leaderNorte.id,
        isActive:  true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_con_002" },
      update: {},
      create: {
        id:        "user_con_002",
        zohoId:    "zoho_con_002",
        email:     "keila.rivera@windmarhome.com",
        name:      "Keila Rivera",
        phone:     "787-555-0202",
        role:      "consultant",
        teamId:    teamNorte.id,
        managerId: leaderNorte.id,
        isActive:  true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_con_003" },
      update: {},
      create: {
        id:        "user_con_003",
        zohoId:    "zoho_con_003",
        email:     "omar.colon@windmarhome.com",
        name:      "Omar Colón",
        phone:     "939-555-0203",
        role:      "consultant",
        teamId:    teamNorte.id,
        managerId: leaderNorte.id,
        isActive:  true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_con_004" },
      update: {},
      create: {
        id:        "user_con_004",
        zohoId:    "zoho_con_004",
        email:     "yaritza.morales@windmarhome.com",
        name:      "Yaritza Morales",
        phone:     "787-555-0204",
        role:      "consultant",
        teamId:    teamSur.id,
        managerId: leaderSur.id,
        isActive:  true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_con_005" },
      update: {},
      create: {
        id:        "user_con_005",
        zohoId:    "zoho_con_005",
        email:     "luis.velez@windmarhome.com",
        name:      "Luis Vélez",
        phone:     "939-555-0205",
        role:      "consultant",
        teamId:    teamSur.id,
        managerId: leaderSur.id,
        isActive:  true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_con_006" },
      update: {},
      create: {
        id:        "user_con_006",
        zohoId:    "zoho_con_006",
        email:     "genesis.ortiz@windmarhome.com",
        name:      "Génesis Ortiz",
        phone:     "787-555-0206",
        role:      "consultant",
        teamId:    teamSur.id,
        managerId: leaderSur.id,
        isActive:  true,
      },
    }),
  ]);

  // Include team leaders as consultants (they also sell)
  const allConsultants = [leaderNorte, leaderSur, ...consultants];

  // ── Users — sales assists ─────────────────────────────────────────────────

  const assists = await Promise.all([
    prisma.user.upsert({
      where: { zohoId: "zoho_sa_001" },
      update: {},
      create: {
        id:       "user_sa_001",
        zohoId:   "zoho_sa_001",
        email:    "carmen.reyes@windmarhome.com",
        name:     "Carmen Reyes",
        phone:    "787-555-0301",
        role:     "sales_assist",
        teamId:   teamNorte.id,
        isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { zohoId: "zoho_sa_002" },
      update: {},
      create: {
        id:       "user_sa_002",
        zohoId:   "zoho_sa_002",
        email:    "rafael.nieves@windmarhome.com",
        name:     "Rafael Nieves",
        phone:    "939-555-0302",
        role:     "sales_assist",
        teamId:   teamSur.id,
        isActive: true,
      },
    }),
  ]);

  console.log(`  ✓ Users: ${allConsultants.length} consultants/leaders, ${assists.length} assists`);

  // ── Deal template data ────────────────────────────────────────────────────
  // Each entry: [consultantIndex, customerName, municipio, kw, batteries, epc, stage, closedDate, source, isCancelled]

  type DealTemplate = {
    consultantIdx: number;
    customerName:  string;
    municipio:     string;
    kw:            number;
    batteries:     number;
    epc:           number;
    stage:         string;
    closedDate:    string;
    source:        string;
    isCancelled:   boolean;
  };

  const dealTemplates: DealTemplate[] = [
    // ── Miguel Torres (idx 0) — top rep: 6 deals, ~32 kW, ~$184k ──────────
    { consultantIdx: 0, customerName: "Roberto Méndez",    municipio: "San Juan",   kw: 6.0,  batteries: 1, epc: 34800,  stage: "pto_approved",          closedDate: "2026-04-02", source: "referral",  isCancelled: false },
    { consultantIdx: 0, customerName: "Ana Lucía Ferrer",  municipio: "Bayamón",    kw: 7.2,  batteries: 2, epc: 42800,  stage: "permit_approved",        closedDate: "2026-04-05", source: "canvass",   isCancelled: false },
    { consultantIdx: 0, customerName: "Pedro Alvarado",    municipio: "Guaynabo",   kw: 5.4,  batteries: 0, epc: 28350,  stage: "installed",              closedDate: "2026-04-08", source: "referral",  isCancelled: false },
    { consultantIdx: 0, customerName: "Marta Quiñones",    municipio: "Carolina",   kw: 4.8,  batteries: 1, epc: 27800,  stage: "ntp_approved",           closedDate: "2026-04-10", source: "canvass",   isCancelled: false },
    { consultantIdx: 0, customerName: "Héctor Fuentes",    municipio: "Trujillo Alto", kw: 5.28, batteries: 0, epc: 26500, stage: "permit_submitted",    closedDate: "2026-04-12", source: "referral",  isCancelled: false },
    { consultantIdx: 0, customerName: "Ivette Salgado",    municipio: "San Juan",   kw: 3.6,  batteries: 1, epc: 23800,  stage: "signed",                 closedDate: "2026-04-14", source: "web_lead",  isCancelled: false },
    // Miguel cancelled deal
    { consultantIdx: 0, customerName: "Wilfredo Pérez",    municipio: "Bayamón",    kw: 4.0,  batteries: 0, epc: 21000,  stage: "cancelled",              closedDate: "2026-04-07", source: "canvass",   isCancelled: true  },

    // ── Sofía Delgado (idx 1) — 5 deals ───────────────────────────────────
    { consultantIdx: 1, customerName: "Elisa Vázquez",     municipio: "Ponce",      kw: 9.6,  batteries: 2, epc: 56000,  stage: "pto_approved",          closedDate: "2026-04-01", source: "referral",  isCancelled: false },
    { consultantIdx: 1, customerName: "José Negrón",        municipio: "Juana Díaz", kw: 7.8,  batteries: 1, epc: 44200,  stage: "inspection_passed",     closedDate: "2026-04-03", source: "canvass",   isCancelled: false },
    { consultantIdx: 1, customerName: "Nilsa Cardona",      municipio: "Ponce",      kw: 6.6,  batteries: 0, epc: 34650,  stage: "installed",              closedDate: "2026-04-09", source: "referral",  isCancelled: false },
    { consultantIdx: 1, customerName: "Emmanuel Cruz",      municipio: "Coamo",      kw: 5.4,  batteries: 1, epc: 30400,  stage: "ntp_submitted",          closedDate: "2026-04-13", source: "web_lead",  isCancelled: false },
    { consultantIdx: 1, customerName: "Graciela Medina",    municipio: "Santa Isabel", kw: 4.2, batteries: 0, epc: 22050, stage: "pre_engineering",        closedDate: "2026-04-15", source: "canvass",   isCancelled: false },

    // ── Javier Santiago (idx 2) — 5 deals ────────────────────────────────
    { consultantIdx: 2, customerName: "Luz María Rosario",  municipio: "Caguas",     kw: 8.4,  batteries: 1, epc: 48700,  stage: "pto_submitted",          closedDate: "2026-04-02", source: "referral",  isCancelled: false },
    { consultantIdx: 2, customerName: "Ramón Acosta",       municipio: "Humacao",    kw: 7.2,  batteries: 0, epc: 37800,  stage: "permit_approved",        closedDate: "2026-04-06", source: "canvass",   isCancelled: false },
    { consultantIdx: 2, customerName: "Damaris Lebron",     municipio: "Yabucoa",    kw: 5.0,  batteries: 2, epc: 30000,  stage: "ntp_approved",           closedDate: "2026-04-09", source: "referral",  isCancelled: false },
    { consultantIdx: 2, customerName: "Félix Serrano",      municipio: "Caguas",     kw: 6.0,  batteries: 1, epc: 33500,  stage: "engineering_complete",   closedDate: "2026-04-11", source: "web_lead",  isCancelled: false },
    { consultantIdx: 2, customerName: "Yadira Bermúdez",    municipio: "Gurabo",     kw: 4.8,  batteries: 0, epc: 25200,  stage: "signed",                 closedDate: "2026-04-14", source: "canvass",   isCancelled: false },

    // ── Keila Rivera (idx 3) — 4 deals ───────────────────────────────────
    { consultantIdx: 3, customerName: "Augusto Figueroa",   municipio: "Arecibo",    kw: 10.2, batteries: 1, epc: 58600,  stage: "pto_approved",          closedDate: "2026-04-04", source: "referral",  isCancelled: false },
    { consultantIdx: 3, customerName: "Marisol Álvarez",    municipio: "Utuado",     kw: 6.6,  batteries: 0, epc: 34650,  stage: "installed",              closedDate: "2026-04-07", source: "canvass",   isCancelled: false },
    { consultantIdx: 3, customerName: "Benicio Torres",     municipio: "Hatillo",    kw: 5.4,  batteries: 1, epc: 30400,  stage: "permit_submitted",       closedDate: "2026-04-11", source: "referral",  isCancelled: false },
    { consultantIdx: 3, customerName: "Gabriela Centeno",   municipio: "Barceloneta", kw: 4.2, batteries: 0, epc: 22050, stage: "pre_engineering",         closedDate: "2026-04-13", source: "web_lead",  isCancelled: false },

    // ── Omar Colón (idx 4) — 4 deals ─────────────────────────────────────
    { consultantIdx: 4, customerName: "Wilfredo Irizarry",  municipio: "Mayagüez",   kw: 9.0,  batteries: 2, epc: 51500,  stage: "inspection_passed",     closedDate: "2026-04-03", source: "referral",  isCancelled: false },
    { consultantIdx: 4, customerName: "Patricia Ocasio",    municipio: "Hormigueros", kw: 6.0, batteries: 0, epc: 31500, stage: "permit_approved",         closedDate: "2026-04-06", source: "canvass",   isCancelled: false },
    { consultantIdx: 4, customerName: "Reinaldo Burgos",    municipio: "Cabo Rojo",  kw: 5.4,  batteries: 1, epc: 30400,  stage: "ntp_approved",           closedDate: "2026-04-10", source: "referral",  isCancelled: false },
    { consultantIdx: 4, customerName: "Yolanda Maldonado",  municipio: "San Germán", kw: 4.8,  batteries: 0, epc: 25200,  stage: "signed",                 closedDate: "2026-04-14", source: "web_lead",  isCancelled: false },

    // ── Yaritza Morales (idx 5) — 3 deals ────────────────────────────────
    { consultantIdx: 5, customerName: "Arnaldo Ramos",      municipio: "Guayama",    kw: 7.8,  batteries: 1, epc: 44200,  stage: "pto_approved",          closedDate: "2026-04-05", source: "referral",  isCancelled: false },
    { consultantIdx: 5, customerName: "Delma Santos",       municipio: "Arroyo",     kw: 5.4,  batteries: 0, epc: 28350,  stage: "installed",              closedDate: "2026-04-10", source: "canvass",   isCancelled: false },
    { consultantIdx: 5, customerName: "Hector Báez",        municipio: "Patillas",   kw: 4.0,  batteries: 1, epc: 22500,  stage: "ntp_submitted",          closedDate: "2026-04-13", source: "referral",  isCancelled: false },

    // ── Luis Vélez (idx 6) — 3 deals ─────────────────────────────────────
    { consultantIdx: 6, customerName: "Norma Aponte",       municipio: "Manati",     kw: 8.4,  batteries: 0, epc: 44100,  stage: "permit_approved",        closedDate: "2026-04-04", source: "canvass",   isCancelled: false },
    { consultantIdx: 6, customerName: "Alejandro Pagan",    municipio: "Vega Baja",  kw: 6.0,  batteries: 1, epc: 33500,  stage: "engineering_complete",   closedDate: "2026-04-08", source: "referral",  isCancelled: false },
    { consultantIdx: 6, customerName: "Brenda Guadalupe",   municipio: "Ciales",     kw: 4.2,  batteries: 0, epc: 22050,  stage: "signed",                 closedDate: "2026-04-13", source: "web_lead",  isCancelled: false },

    // ── Génesis Ortiz (idx 7) — 3 deals ──────────────────────────────────
    { consultantIdx: 7, customerName: "César Osorio",       municipio: "Fajardo",    kw: 6.6,  batteries: 1, epc: 37900,  stage: "installed",              closedDate: "2026-04-06", source: "referral",  isCancelled: false },
    { consultantIdx: 7, customerName: "Diana Montalvo",     municipio: "Naguabo",    kw: 5.0,  batteries: 0, epc: 26250,  stage: "permit_submitted",       closedDate: "2026-04-09", source: "canvass",   isCancelled: false },
    { consultantIdx: 7, customerName: "Ernesto Chico",      municipio: "Ceiba",      kw: 4.2,  batteries: 1, epc: 23400,  stage: "pre_engineering",        closedDate: "2026-04-12", source: "web_lead",  isCancelled: false },

    // ── March 2026 historical deals (mixed consultants) ───────────────────
    { consultantIdx: 0, customerName: "Isabel Crespo",      municipio: "San Juan",   kw: 5.4,  batteries: 1, epc: 30400,  stage: "pto_approved",          closedDate: "2026-03-10", source: "referral",  isCancelled: false },
    { consultantIdx: 1, customerName: "Sergio Velázquez",   municipio: "Ponce",      kw: 7.2,  batteries: 0, epc: 37800,  stage: "pto_approved",          closedDate: "2026-03-15", source: "canvass",   isCancelled: false },
    { consultantIdx: 2, customerName: "Tania Cruz",         municipio: "Caguas",     kw: 6.0,  batteries: 2, epc: 35000,  stage: "pto_approved",          closedDate: "2026-03-20", source: "referral",  isCancelled: false },
    { consultantIdx: 3, customerName: "Ulises Marcano",     municipio: "Arecibo",    kw: 9.0,  batteries: 1, epc: 51500,  stage: "pto_approved",          closedDate: "2026-03-22", source: "canvass",   isCancelled: false },
    { consultantIdx: 4, customerName: "Vivian Caraballo",   municipio: "Mayagüez",   kw: 5.4,  batteries: 0, epc: 28350,  stage: "pto_approved",          closedDate: "2026-03-25", source: "referral",  isCancelled: false },
  ];

  console.log(`  ✓ Creating ${dealTemplates.length} deals…`);

  // ── Create leads + deals ──────────────────────────────────────────────────

  let dealCount = 0;
  let leadCount = 0;
  let commissionCount = 0;

  for (let i = 0; i < dealTemplates.length; i++) {
    const t = dealTemplates[i];
    const consultant = allConsultants[t.consultantIdx];
    const assist = i % 2 === 0 ? assists[0] : assists[1];
    const dealIdx = i + 1;

    // Create lead first (for most deals)
    const hasLead = !t.isCancelled;

    let leadId: string | null = null;

    if (hasLead) {
      const leadCode = `L-PR-2026-${pad(dealIdx)}`;
      const leadZohoId = `zoho_lead_${pad(dealIdx)}`;

      const lead = await prisma.lead.upsert({
        where: { zohoId: leadZohoId },
        update: {},
        create: {
          zohoId:       leadZohoId,
          dealCode:     leadCode,
          customerName: t.customerName,
          address:      `${100 + dealIdx} Calle Principal`,
          municipio:    t.municipio,
          zipCode:      `0060${(dealIdx % 9) + 1}`,
          phone:        `787-555-${String(1000 + dealIdx).padStart(4, "0")}`,
          status:       "sold",
          source:       t.source,
          consultantId: consultant.id,
          salesAssistId: assist.id,
          createdAt:    d(t.closedDate),
        },
      });

      leadId = lead.id;
      leadCount++;
    }

    // Create deal
    const dealCode = `D-PR-2026-${pad(dealIdx)}`;
    const dealZohoId = `zoho_deal_${pad(dealIdx)}`;
    const closedDate = d(t.closedDate);

    // Avoid unique constraint: only link lead if no deal already has it
    const existingDealWithLead = leadId
      ? await prisma.deal.findFirst({ where: { leadId } })
      : null;

    const deal = await prisma.deal.upsert({
      where: { zohoId: dealZohoId },
      update: {},
      create: {
        zohoId:        dealZohoId,
        dealCode:      dealCode,
        leadId:        leadId && !existingDealWithLead ? leadId : null,
        consultantId:  consultant.id,
        salesAssistId: assist.id,
        customerName:  t.customerName,
        address:       `${100 + dealIdx} Calle Principal, ${t.municipio}`,
        municipio:     t.municipio,
        stage:         t.stage,
        systemSizeKw:  t.kw,
        batteryCount:  t.batteries,
        epcValue:      t.epc,
        closedDate:    closedDate,
        utility:       "LUMA",
        financingType: dealIdx % 3 === 0 ? "cash" : "loan",
        source:        t.source,
        stageChangedAt: closedDate,
        isCancelled:   t.isCancelled,
        createdAt:     closedDate,
      },
    });

    dealCount++;

    // Create estimated commission for non-cancelled deals
    if (!t.isCancelled && t.kw > 0) {
      const amount = calcSolarCommission(t.kw, t.batteries);

      await prisma.commission.upsert({
        where: {
          // Use a pseudo-unique key; in prod the trigger handles this
          zohoId: `zoho_comm_${pad(dealIdx)}`,
        },
        update: {},
        create: {
          zohoId:           `zoho_comm_${pad(dealIdx)}`,
          dealId:           deal.id,
          userId:           consultant.id,
          type:             "solar",
          lineLevel:        "direct",
          amount:           amount,
          status:           "estimated",
          paidAmount:       0,
          chargebackAmount: 0,
          createdAt:        closedDate,
        },
      });

      commissionCount++;
    }
  }

  console.log(`  ✓ Deals created: ${dealCount}`);
  console.log(`  ✓ Leads created: ${leadCount}`);
  console.log(`  ✓ Commission records created: ${commissionCount}`);

  // ── Summary check ─────────────────────────────────────────────────────────

  const miguelDeals = dealTemplates.filter(
    (t) => t.consultantIdx === 0 && !t.isCancelled && t.closedDate.startsWith("2026-04")
  );
  const miguelKw      = miguelDeals.reduce((s, t) => s + t.kw, 0);
  const miguelRevenue = miguelDeals.reduce((s, t) => s + t.epc, 0);

  console.log("\n  📊 Leaderboard preview (April 2026 — Miguel Torres):");
  console.log(`     Deals: ${miguelDeals.length} | KW: ${miguelKw.toFixed(2)} | Revenue: $${miguelRevenue.toLocaleString()}`);
  console.log("\n✅  Seed complete.");
}

main()
  .catch((e) => {
    console.error("❌  Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
