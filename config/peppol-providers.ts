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
    badge: { label: 'Le plus utilisé en Belgique', color: 'orange' },
    isRecommended: true,
    subtitle: 'Compta + facturation tout-en-un',
    description: 'La plateforme belge de référence avec 120 000+ utilisateurs. Idéale si vous avez aussi besoin de gérer votre comptabilité.',
    pricing: 'à partir de 7,50€/mois',
    url: 'https://www.billit.eu/fr-be/',
    logo: '/partners/billit.svg',
    instructions: [
      'Connectez-vous à votre compte Billit (ou créez-en un)',
      'Allez dans "Factures de vente" → "Nouvelle facture"',
      'Cliquez sur "Importer XML/UBL"',
      'Glissez le fichier .xml que vous venez de télécharger de Klaaro',
      'Vérifiez les données et cliquez "Envoyer via Peppol"'
    ],
    signupUrl: 'https://www.billit.be/',
    signupText: 'Vous n\'avez pas encore de compte Billit ? Créez-le en 5 minutes.'
  },
  {
    id: 'accountable',
    name: 'Accountable',
    badge: { label: 'Recommandé par Securex', color: 'blue' },
    subtitle: 'Spécial indépendants',
    description: 'Pensé pour les indépendants belges. Comptabilité, TVA et envoi Peppol intégrés.',
    pricing: 'à partir de 19€/mois (3 mois offerts via Securex)',
    url: 'https://www.accountable.eu/fr-be/',
    logo: '/partners/accountable.svg',
    instructions: [
      'Ouvrez Accountable (web ou app mobile)',
      'Allez dans "Mes factures" → "Nouvelle"',
      'Cliquez "Importer un UBL"',
      'Sélectionnez le fichier .xml téléchargé depuis Klaaro',
      'Validez et envoyez via Peppol'
    ],
    signupUrl: 'https://www.accountable.eu/fr-be/accountable-x-securex',
    signupText: 'Pas encore inscrit ? Profitez de 3 mois offerts via Securex.'
  },
  {
    id: 'e-invoice',
    name: 'e-invoice.be',
    badge: { label: 'Pay-per-use', color: 'green' },
    subtitle: 'Pay-per-use sans abonnement',
    description: 'Belge, simple, 0,25€ par facture envoyée. Idéal si vous facturez peu chaque mois.',
    pricing: '0,25€ par facture (volume discount)',
    url: 'https://app.e-invoice.be/',
    logo: '/partners/e-invoice.svg',
    instructions: [
      'Connectez-vous à app.e-invoice.be',
      'Cliquez "Nouvelle facture sortante"',
      'Onglet "Importer XML/UBL"',
      'Uploadez le fichier .xml de Klaaro',
      'L\'envoi Peppol est automatique'
    ],
    signupUrl: 'https://app.e-invoice.be/register',
    signupText: 'Pas encore de compte ? Inscription gratuite, KYC en 24-48h.'
  },
  {
    id: 'peppol-box',
    name: 'Peppol Box',
    badge: { label: 'À partir de 5€/mois', color: 'slate' },
    subtitle: 'Réception simple par email',
    description: 'Recevez vos factures Peppol directement dans votre boîte mail. Envoi disponible à partir du plan Starter.',
    pricing: '5€/mois (Starter) - 25€/mois (Integration)',
    url: 'https://www.peppol-box.be/',
    logo: '/partners/peppol-box.svg',
    instructions: [
      'Connectez-vous à votre Peppol Box',
      'Allez dans "Envoi de factures" → "Import XML"',
      'Glissez le fichier .xml depuis Klaaro',
      'Confirmez l\'envoi'
    ]
  },
  {
    id: 'odoo',
    name: 'Odoo',
    badge: { label: 'Gratuit', color: 'purple' },
    subtitle: 'ERP open-source avec Peppol gratuit',
    description: 'Si vous utilisez déjà Odoo, l\'envoi Peppol est inclus gratuitement, sans limite.',
    pricing: 'Gratuit pour Peppol (l\'application Odoo facturée à part)',
    url: 'https://www.odoo.com/electronic-invoicing/belgium',
    logo: '/partners/odoo.svg',
    instructions: [
      'Ouvrez votre Odoo dans le module Comptabilité',
      'Allez dans "Clients" → "Factures"',
      'Cliquez "Nouvelle" → "Importer XML"',
      'Sélectionnez le fichier .xml de Klaaro',
      'Validez : Odoo envoie automatiquement via Peppol'
    ]
  }
];
