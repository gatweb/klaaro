# Klaaro - Facturation Intelligente pour Indépendants Belges

Klaaro est une application web moderne conçue pour simplifier la vie des indépendants en Belgique. Elle permet de scanner des reçus et factures via OCR (AI), de générer des fichiers XML/UBL conformes à la norme Peppol BIS 3.0, et de gérer ses crédits de facturation.

## 🚀 Fonctionnalités

- **OCR Intelligent (Mistral AI) :** Extraction automatique des données depuis une photo ou un fichier.
- **Conformité UBL/Peppol :** Génération de fichiers XML structurés selon les standards européens (EN 16931).
- **Gestion des Crédits :** Paiement sécurisé via Stripe pour l'utilisation du service OCR.
- **Multilingue :** Entièrement traduit en Français, Anglais et Néerlandais.
- **Sécurité :** Validation des numéros de TVA belges et protection contre les abus.

## 🛠️ Stack Technique

- **Framework :** Next.js 16.1 (App Router)
- **UI :** React 19 / Tailwind CSS / Lucide Icons
- **Backend :** Supabase (Auth, DB, RLS)
- **AI/OCR :** Mistral AI (pixtral-12b)
- **Paiements :** Stripe
- **Emails :** Resend
- **Notifications :** Sonner (Toasts)
- **Tests :** Vitest

## 📦 Installation & Setup

1. **Cloner le dépôt :**
   ```bash
   git clone <repository-url>
   cd Klaaro
   ```

2. **Installer les dépendances :**
   ```bash
   npm install
   ```

3. **Variables d'environnement :**
   Copiez `.env.example` en `.env.local` et remplissez les valeurs.
   ```bash
   cp .env.example .env.local
   ```

4. **Lancer le serveur de développement :**
   ```bash
   npm run dev
   ```

## 🧪 Tests

Pour lancer les tests unitaires (UBL, validation) :
```bash
npm test
```

## 🔒 Sécurité & RGPD

Le projet inclut :
- Validation des types via TypeScript.
- Protection des API (Rate limiting, Masquage des erreurs en prod).
- Politique de confidentialité exhaustive (`PRIVACY.md`).

## 📄 Licence

Propriété de Klaaro. Tous droits réservés.
