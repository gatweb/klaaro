// config/peppol-providers.ts

export interface PeppolProvider {
  id: string;
  name: string;
  badge?: { label: string; color: 'orange' | 'green' | 'blue' | 'purple' | 'slate' };
  isRecommended?: boolean;
  subtitle: string;
  description: string;
  pricing: string;
  url: string;
  logo: string;
  instructions: string[];
  signupUrl?: string;
  signupText?: string;
}

export const PEPPOL_PROVIDERS: PeppolProvider[] = [
  {
    id: 'billit',
    name: 'Billit',
    badge: { label: '', color: 'orange' },
    isRecommended: true,
    subtitle: '',
    description: '',
    pricing: '',
    url: 'https://www.billit.eu/fr-be/',
    logo: '/partners/billit.svg',
    instructions: [],
    signupUrl: 'https://www.billit.be/',
    signupText: ''
  },
  {
    id: 'accountable',
    name: 'Accountable',
    badge: { label: '', color: 'blue' },
    subtitle: '',
    description: '',
    pricing: '',
    url: 'https://www.accountable.eu/fr-be/',
    logo: '/partners/accountable.svg',
    instructions: [],
    signupUrl: 'https://www.accountable.eu/fr-be/accountable-x-securex',
    signupText: ''
  },
  {
    id: 'e-invoice',
    name: 'e-invoice.be',
    badge: { label: '', color: 'green' },
    subtitle: '',
    description: '',
    pricing: '',
    url: 'https://app.e-invoice.be/',
    logo: '/partners/e-invoice.svg',
    instructions: []
  },
  {
    id: 'peppol-box',
    name: 'Peppol Box',
    badge: { label: '', color: 'slate' },
    subtitle: '',
    description: '',
    pricing: '',
    url: 'https://www.peppol-box.be/',
    logo: '/partners/peppol-box.svg',
    instructions: []
  },
  {
    id: 'odoo',
    name: 'Odoo',
    badge: { label: '', color: 'purple' },
    subtitle: '',
    description: '',
    pricing: '',
    url: 'https://www.odoo.com/electronic-invoicing/belgium',
    logo: '/partners/odoo.svg',
    instructions: []
  }
];
