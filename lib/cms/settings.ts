import type { Field } from './fields'

/** Single-document pages in the dashboard: site details, ministry, home page. */

export type SettingKey = 'site' | 'ministry' | 'home'

export interface SettingDef {
  key: SettingKey
  label: string
  description: string
  /** Who can edit it. Site details hold the payment numbers, so admins only. */
  adminOnly: boolean
  fields: Field[]
}

const socials: Field = {
  name: 'socials',
  label: 'Social media links',
  kind: 'group',
  fields: [
    { name: 'youtube', label: 'YouTube', kind: 'url' },
    { name: 'facebook', label: 'Facebook', kind: 'url' },
    { name: 'instagram', label: 'Instagram', kind: 'url' },
    { name: 'tiktok', label: 'TikTok', kind: 'url' },
    { name: 'x', label: 'X (Twitter)', kind: 'url' },
  ],
}

export const settings: SettingDef[] = [
  {
    key: 'home',
    label: 'Home page',
    description: 'The photos that riffle through the top of the home page.',
    adminOnly: false,
    fields: [
      {
        name: 'heroSlides',
        label: 'Hero photos',
        kind: 'images',
        help: 'Shown in this order. Wide landscape photos at least 1280px wide work best; keep the subject near the centre. The caption is the short label on each photo’s tab.',
      },
    ],
  },
  {
    key: 'ministry',
    label: 'Ministry & team',
    description: 'Vision, mission, values, story, impact figures and the team.',
    adminOnly: false,
    fields: [
      { name: 'vision', label: 'Vision', kind: 'textarea' },
      { name: 'mission', label: 'Mission', kind: 'textarea' },
      {
        name: 'values',
        label: 'Values',
        kind: 'list',
        itemLabel: 'value',
        titleField: 'title',
        empty: { title: '', description: '' },
        fields: [
          { name: 'title', label: 'Title', kind: 'text', required: true },
          { name: 'description', label: 'Description', kind: 'textarea' },
        ],
      },
      { name: 'story', label: 'Our story', kind: 'paragraphs' },
      {
        name: 'stats',
        label: 'Impact figures',
        kind: 'list',
        itemLabel: 'figure',
        titleField: 'label',
        help: 'When a figure grows with visit reports, its number here is the starting total, and every approved report adds to it.',
        empty: { label: '', value: 0, suffix: '', source: '' },
        fields: [
          { name: 'label', label: 'Label', kind: 'text', required: true },
          { name: 'value', label: 'Starting number', kind: 'number', required: true },
          { name: 'suffix', label: 'After the number', kind: 'text', help: 'For example "+".' },
          {
            name: 'source',
            label: 'Grows with visit reports',
            kind: 'select',
            options: [
              { value: '', label: 'No, fixed number' },
              { value: 'schools', label: 'Yes: new schools visited' },
              { value: 'students', label: 'Yes: students reached' },
              { value: 'decisions', label: 'Yes: decisions for Christ' },
            ],
          },
        ],
      },
      {
        name: 'team',
        label: 'Team members',
        kind: 'list',
        itemLabel: 'team member',
        titleField: 'name',
        empty: { name: '', role: '', bio: '' },
        fields: [
          { name: 'name', label: 'Name', kind: 'text', required: true },
          { name: 'role', label: 'Role', kind: 'text' },
          { name: 'bio', label: 'Bio', kind: 'textarea' },
          { name: 'photo', label: 'Photo', kind: 'image' },
        ],
      },
    ],
  },
  {
    key: 'site',
    label: 'Site details',
    description: 'Contact details, social links and giving details.',
    adminOnly: true,
    fields: [
      { name: 'name', label: 'Ministry name', kind: 'text', required: true },
      { name: 'shortName', label: 'Short name', kind: 'text', required: true },
      { name: 'tagline', label: 'Tagline', kind: 'text', required: true },
      { name: 'missionStatement', label: 'Mission statement', kind: 'textarea', required: true },
      { name: 'url', label: 'Website address', kind: 'url', required: true },
      {
        name: 'contact',
        label: 'Contact',
        kind: 'group',
        fields: [
          { name: 'whatsapp', label: 'WhatsApp number', kind: 'text', help: 'With country code: +2547…' },
          { name: 'phone', label: 'Phone number', kind: 'text' },
          { name: 'email', label: 'Email', kind: 'email', required: true },
          { name: 'location', label: 'Location', kind: 'text' },
        ],
      },
      socials,
      {
        name: 'giving',
        label: 'Giving',
        kind: 'group',
        fields: [
          { name: 'message', label: 'Message', kind: 'textarea' },
          {
            name: 'mpesa',
            label: 'M-Pesa',
            kind: 'group',
            fields: [
              { name: 'paybill', label: 'Paybill', kind: 'text' },
              { name: 'account', label: 'Account', kind: 'text' },
              { name: 'tillNumber', label: 'Till number', kind: 'text' },
              { name: 'sendMoneyPhone', label: 'Send Money number', kind: 'text' },
            ],
          },
          {
            name: 'bank',
            label: 'Bank',
            kind: 'group',
            fields: [
              { name: 'bankName', label: 'Bank name', kind: 'text' },
              { name: 'branch', label: 'Branch', kind: 'text' },
              { name: 'accountName', label: 'Account name', kind: 'text' },
              { name: 'accountNumber', label: 'Account number', kind: 'text' },
              { name: 'swiftCode', label: 'SWIFT code', kind: 'text' },
            ],
          },
          { name: 'internationalNote', label: 'Note for international givers', kind: 'textarea' },
        ],
      },
    ],
  },
]

export function getSettingDef(key: string): SettingDef | undefined {
  return settings.find((s) => s.key === key)
}
