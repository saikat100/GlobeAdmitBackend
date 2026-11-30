/**
 * GlobeAdmit seed — study-abroad service categories + default platform settings.
 * Idempotent: safe to run repeatedly (`npm run prisma:seed`). Upserts by slug/key,
 * never deletes anything.
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const categories = [
  {
    name: 'Visa Processing',
    slug: 'visa-processing',
    icon: 'FileCheck',
    description: 'Student visa application support — documentation, forms, interview preparation and submission.',
  },
  {
    name: 'University Application',
    slug: 'university-application',
    icon: 'GraduationCap',
    description: 'University and program selection, application preparation, SOP/LOR guidance and admission follow-up.',
  },
  {
    name: 'Legal Support',
    slug: 'legal-support',
    icon: 'Scale',
    description: 'Legal advice and document attestation for study, visa and residency matters abroad.',
  },
  {
    name: 'Document Translation',
    slug: 'document-translation',
    icon: 'Languages',
    description: 'Certified translation of transcripts, certificates and supporting documents for admissions and visas.',
  },
  {
    name: 'Immigration Consultation',
    slug: 'immigration-consultation',
    icon: 'Globe',
    description: 'Expert guidance on study permits, post-study work routes and long-term immigration pathways.',
  },
  {
    name: 'Health Insurance',
    slug: 'health-insurance',
    icon: 'ShieldCheck',
    description: 'Student health and travel insurance plans that meet visa and university requirements.',
  },
]

const settings = [
  { key: 'site_name', value: 'GlobeAdmit', group: 'general', label: 'Site Name' },
  { key: 'support_email', value: 'support@globeadmit.com', group: 'general', label: 'Support Email' },
  { key: 'commission_rate', value: '10', group: 'finance', label: 'Default Commission Rate (%)' },
  { key: 'currency_default', value: 'USD', group: 'finance', label: 'Default Currency' },
  { key: 'maintenance_mode', value: 'false', group: 'system', label: 'Maintenance Mode' },
  { key: 'max_upload_size_mb', value: '10', group: 'system', label: 'Max Upload Size (MB)' },
  { key: 'booking_auto_cancel_days', value: '3', group: 'booking', label: 'Auto-cancel Unpaid Bookings After (days)' },
  { key: 'facebook_url', value: 'https://facebook.com/globeadmit', group: 'social', label: 'Facebook Page URL' },
]

async function main() {
  for (const [i, c] of categories.entries()) {
    await prisma.serviceCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, description: c.description, sortOrder: i },
      create: { ...c, sortOrder: i },
    })
  }
  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }
  console.log(`Seeded ${categories.length} categories and ${settings.length} settings`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
