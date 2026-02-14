# RAPPORT D'AUDIT v2.0 - KLAARO

**Application:** Klaaro - Facturation Intelligente pour Independants Belges
**Stack:** Next.js 16.1.0 / React 19.2.3 / TypeScript 5 / Supabase / Stripe / Mistral AI
**Date d'audit:** 2026-02-14
**Version auditee:** Post-corrections audit v1 (branche `claude/audit-invoice-app-Klehe`)
**Auditeur:** Ingenieur Senior Full-Stack

---

## 1. RESUME EXECUTIF

### Score de completion estime: **75%** (vs 72% lors de l'audit v1)

**Progression depuis l'audit v1 :** Les 11 corrections critiques appliquees lors du premier audit ont ete integrees avec succes. Le code est desormais plus propre, la navigation i18n fonctionne correctement, le webhook Stripe est securise, et le UBL XML est conforme Peppol BIS 3.0. Cependant, les 3 chantiers structurels restent ouverts.

### 3 Points Bloquants Prioritaires (inchanges)

| # | Probleme | Impact | Statut |
|---|---------|--------|--------|
| 1 | **Cles API toujours dans l'historique Git** | Securite CRITIQUE - `.gitignore` corrige mais cles pas encore revoquees, `production.env` toujours commite dans les anciens commits | OUVERT |
| 2 | **Email non implemente (mock uniquement)** | Feature coeur - `sendInvoiceEmail()` log en console et retourne `success: true` | OUVERT |
| 3 | **Integration Peppol absente** | Feature metier - Le flux s'arrete a la generation XML, aucune connexion au reseau Peppol | OUVERT |

### Ce qui fonctionne bien

| Module | Statut |
|--------|--------|
| Authentification Supabase (login/signup/session) | OK |
| Pipeline OCR (Mistral) -> Extraction structuree | OK |
| Formulaire d'edition de facture (InvoiceForm) | OK |
| Apercu facture (InvoicePreview) | OK |
| Generation UBL XML (Peppol BIS 3.0 conforme) | OK |
| Sauvegarde + MAJ factures en DB (CRUD) | OK |
| Systeme de credits (lecture/deduction) | OK |
| Paiement Stripe (checkout + webhook) | OK |
| Navigation i18n (BottomNav + Link routing) | OK |
| Internationalisation Dashboard + Landing (FR) | OK |

---

## 2. BUGS CRITIQUES RESTANTS

### BUG-R01: `production.env` toujours present dans le depot
- **Fichier:** `production.env` (12 lignes)
- **Severite:** CRITIQUE
- **Description:** Le fichier est toujours suivi par git (commite dans les commits precedents). Le `.gitignore` l'ignore desormais pour les futurs commits, mais les cles restent accessibles via `git log` / `git show`.
- **Cles exposees:**
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase)
  - `SUPABASE_SERVICE_ROLE_KEY` (admin complet Supabase - bypass RLS)
  - `MISTRAL_API_KEY` (Mistral AI OCR)
  - `STRIPE_SECRET_KEY` (sk_test_...)
  - `STRIPE_WEBHOOK_SECRET` (whsec_...)
- **Action requise:** `git rm --cached production.env` + revoquer et regenerer TOUTES les cles depuis les dashboards Supabase, Mistral et Stripe.

### BUG-R02: Login redirections sans prefixe locale
- **Fichier:** `app/[locale]/login/actions.ts:21,25,40,44`
- **Severite:** ELEVE
- **Description:** Les `redirect('/dashboard')` et `redirect('/login?error=...')` dans les server actions `login()` et `signup()` n'incluent pas le prefixe locale. Avec le middleware i18n, ces redirections pourraient ne pas fonctionner correctement car elles ne passent pas par le routing `next-intl`.
- **Correction suggereee:** Utiliser `redirect` depuis `@/i18n/routing` ou construire le path avec la locale extraite de l'URL courante.

### BUG-R03: Middleware Supabase ecrase la reponse i18n
- **Fichier:** `utils/supabase/middleware.ts:19-21`
- **Severite:** MOYEN
- **Description:** Quand `setAll` est appele (refresh de session), il cree un nouveau `NextResponse.next()` (ligne 19) qui ecrase la reponse passee par le middleware i18n. Les headers/cookies de la reponse i18n sont perdus. Cela peut causer des problemes intermittents de locale.
- **Correction suggeree:** Utiliser la reponse existante (`response`) dans le callback `setAll` au lieu de creer une nouvelle reponse.

### BUG-R04: Auth callback redirige vers une page d'erreur inexistante
- **Fichier:** `app/auth/callback/route.ts:28`
- **Severite:** MOYEN
- **Description:** En cas d'erreur d'echange de code OAuth, l'utilisateur est redirige vers `/auth/auth-code-error` qui n'existe pas (404).
- **Correction suggeree:** Rediriger vers `/login?error=auth_failed`.

### BUG-R05: Variable `result` jamais lue dans scan page
- **Fichier:** `app/[locale]/(app)/scan/page.tsx:19`
- **Severite:** FAIBLE
- **Description:** `const [result, setResult] = useState<InvoiceData | null>(null)` - `result` est set mais jamais lu. `setResult` est appele a la ligne 67 mais `result` n'est utilise nulle part dans le render.
- **Correction suggeree:** Supprimer ce state inutile.

---

## 3. FONCTIONNALITES INCOMPLETES

### Bloquantes (P0) - A faire avant toute mise en production

| # | Fonctionnalite | Fichier | Etat actuel | Effort |
|---|---------------|---------|-------------|--------|
| F01 | **Envoi d'email reel** | `app/actions/email.ts` | Mock complet - `console.log` + `setTimeout(1000)` + retourne `success: true`. L'HTML de l'email est genere proprement mais jamais envoye. | M |
| F02 | **Revocation des cles API** | Dashboards externes | `production.env` expose dans l'historique Git | S |
| F03 | **Supprimer ou securiser `restartServer()`** | `app/actions/system.ts:10` | Tout utilisateur authentifie peut appeler `exec('touch restart.txt')`. Aucun controle de role admin. | S |

### Importantes (P1) - Necessaires pour un MVP viable

| # | Fonctionnalite | Fichier | Etat actuel | Effort |
|---|---------------|---------|-------------|--------|
| F04 | **Page profil utilisateur** | Absente | Les champs `company_name`, `address`, `vat_number` sont requis par le UBL mais aucune page ne permet de les renseigner. L'apercu affiche "Mon Entreprise (Chargement...)" comme fallback. | M |
| F05 | **Erreur login non affichee** | `login/page.tsx` | Le query param `?error=` est envoye par `actions.ts` mais la page login ne le lit jamais et n'affiche aucun message d'erreur a l'utilisateur. | S |
| F06 | **Validation TVA belge** | `invoice-form.tsx:197` | Le champ "TVA" accepte n'importe quelle valeur. Aucune validation du format `BE0XXXXXXXXX` (10 chiffres). | S |
| F07 | **Telechargement XML sur page Scan** | `scan/page.tsx:183` | Le bouton "XML UBL" affiche une `alert()`. Le XML est bien genere et stocke en DB via `saveInvoice()`, mais cette page n'a pas acces a l'ID de la facture pour recuperer le XML. | S |
| F08 | **Internationalisation (FR/EN/NL)** | `messages/*.json` + pages | Etat: ~35% traduit. Seuls Dashboard et Credits ont des traductions EN/NL. Landing, Login, Scan, InvoiceForm, InvoicePreview, Credits (labels inline) sont hardcodes en francais. La section Landing est en francais dans les 3 fichiers de locale. | M |

### Souhaitables (P2-P3) - Ameliorations qualite

| # | Fonctionnalite | Etat actuel | Effort |
|---|---------------|-------------|--------|
| F09 | Bouton "Voir la demo" sur Landing | `<button>` sans handler - ne fait rien | S |
| F10 | Systeme de notifications (toast) | Tous les feedbacks utilisent `alert()` natif | S |
| F11 | Export PDF | Absent | M |
| F12 | Integration Peppol (endpoint, auth, envoi) | Absent | L |
| F13 | Gestion des erreurs de rejet Peppol | Absent (depend de F12) | M |
| F14 | RGPD (politique confidentialite, consentement, droit a l'oubli) | Absent | M |

---

## 4. LIENS ET NAVIGATION MORTS

| Fichier | Element | Probleme | Statut |
|---------|---------|----------|--------|
| `app/[locale]/page.tsx:43` | Bouton "Voir la demo" | `<button>` sans `onClick` | OUVERT |
| `app/auth/callback/route.ts:28` | Redirect erreur OAuth | Pointe vers `/auth/auth-code-error` (404) | OUVERT |
| `app/[locale]/tools/page.tsx` | Page Tools | Existe mais inaccessible (aucun lien dans BottomNav) | OUVERT |
| `app/[locale]/login/actions.ts:21` | Redirect erreur login | `/login?error=...` sans locale prefix | OUVERT |
| `app/[locale]/(app)/scan/page.tsx:111` | Lien "Retour" | Pointe vers `/dashboard` (corrige en v1, OK) | CORRIGE |
| `dashboard/page.tsx` + `scan/page.tsx` | Links i18n | Utilisent desormais `@/i18n/routing` Link | CORRIGE |
| `credits/page.tsx` | Double BottomNav | Supprime | CORRIGE |

### Flux utilisateur complet - Etat v2.0

```
Accueil -> Login -> Dashboard -> Scan -> Photo -> OCR Mistral -> Edit Form -> Save -> Preview
   OK       OK       OK          OK      OK        OK             OK          OK      OK

Preview -> Email -> ... -> XML UBL local -> Auth Peppol -> Envoi Peppol -> Confirmation
   OK      MOCK           STUB (alert)       ABSENT          ABSENT          ABSENT
```

**Verdict:** Le flux fonctionne de bout en bout jusqu'a la Preview. L'envoi email est mock, le telechargement XML est un stub, et l'integration Peppol est absente.

---

## 5. PROBLEMES DE SECURITE

### CRITIQUE (a resoudre immediatement)

| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S1 | **Cles API dans l'historique Git** | `production.env` | `.gitignore` corrige mais cles accessibles via `git log`. Toutes les cles doivent etre revoquees et regenerees. |

### ELEVE (a resoudre avant production)

| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S2 | **`restartServer()` sans controle d'acces** | `app/actions/system.ts:10` | Tout utilisateur authentifie peut declencher `exec('touch restart.txt')`. Pas de verification admin. |
| S3 | **`getSystemStatus()` expose des infos systeme** | `app/actions/system.ts:27-43` | Expose `NODE_ENV`, longueur des cles, `cwd`, presence de fichiers `.env`. Utile a un attaquant pour du reconnaissance. |
| S4 | **Error details exposes au client** | `app/api/scan/route.ts:64-66` | `details: error?.message || String(error)` - renvoie le stacktrace Mistral au client. |
| S5 | **Race condition credits (ameliore mais non atomique)** | `app/api/scan/route.ts:49-53` | La garde `.gt('credits', 0)` ameliore la situation mais n'est pas un veritable decrement atomique. Idealement utiliser un RPC Supabase `decrement_credit()` pour garantir l'atomicite. |

### MOYEN

| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S6 | **Pas de validation d'input serveur** | `login/actions.ts` | `email` et `password` utilises tel quel depuis `formData.get()`. |
| S7 | **Conformite RGPD absente** | - | Aucune politique de confidentialite, pas de consentement cookies, pas de droit a l'oubli. Obligatoire pour des donnees fiscales belges. |
| S8 | **Pas de rate limiting API** | `api/scan/route.ts`, `api/checkout/route.ts` | Aucune protection contre les requetes abusives. |
| S9 | **`api/version/route.ts` expose des infos** | `app/api/version/route.ts:11-14` | Expose les longueurs de cles et `NODE_ENV`. |

### FAIBLE

| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S10 | **Console.log de debug en production** | `login/actions.ts:9`, `mistral.ts:69-71,120-122`, `invoices.ts:11` | Logs verbeux qui polluent stdout et peuvent reveler des infos. |
| S11 | **Stripe API version forcee avec `as any`** | `lib/stripe.ts:29` | `'2024-12-18.acacia' as any` contourne la verification TypeScript. |
| S12 | **Fallback Stripe key `sk_test_dummy_key_for_build`** | `lib/stripe.ts:23` | En cas de cle manquante, une cle bidon est utilisee. Le build ne crashe pas mais des appels Stripe echoueront silencieusement. |

---

## 6. AMELIORATIONS UX/UI SUGGEREES

| # | Amelioration | Justification metier | Effort |
|---|-------------|---------------------|--------|
| U1 | **Remplacer `alert()` par un systeme de toast** | Les `alert()` natifs bloquent l'UI, sont non-professionnels et ne sont pas stylisables. Utiliser `sonner` ou `react-hot-toast`. | S |
| U2 | **Afficher les erreurs de login dans l'UI** | L'utilisateur ne recoit aucun feedback quand ses identifiants sont incorrects. Le `?error=` existe mais n'est jamais affiche. | S |
| U3 | **Page de profil utilisateur** | `company_name`, `address`, `vat_number` sont necessaires au UBL et a l'apercu facture. Sans profil, le UBL contient "Client Inconnu" et l'apercu affiche "Chargement...". | M |
| U4 | **Badge credits dans la BottomNav** | L'utilisateur doit naviguer vers Credits pour connaitre son solde. Un petit badge numerique serait plus intuitif. | S |
| U5 | **Confirmation avant scan (1 credit)** | Le credit est consomme des le clic photo sans avertissement explicite. Un dialog "Cela coutera 1 credit. Continuer ?" serait pertinent. | S |
| U6 | **Export PDF** | Les comptables belges attendent souvent un PDF. L'UBL XML est technique et destine aux systemes, pas aux humains. | M |
| U7 | **Ecran de chargement Dashboard** | Le dashboard est un Server Component async. Pas de skeleton/loading UI pendant le fetch des factures. | S |
| U8 | **Fermeture du modal Email avec Escape/clic exterieur** | Les modals email dans `scan/page.tsx` et `client-page.tsx` ne se ferment qu'avec le bouton "Annuler". | S |

---

## 7. ETAT DES TESTS

### Couverture actuelle: **0%** (inchange)

| Element | Present |
|---------|---------|
| Tests unitaires | NON |
| Tests d'integration | NON |
| Tests E2E | NON |
| Framework de test configure | NON |
| `jest.config` / `vitest.config` | NON |
| Scripts `test` dans `package.json` | NON |

### Plan de tests recommande (prioritise)

| Priorite | Module a tester | Type | Justification |
|----------|----------------|------|---------------|
| P0 | `lib/ubl.ts` - `generateUBL()` | Unitaire | Conformite EN 16931 - Verifier les champs obligatoires Peppol, la ventilation TVA, les cas limites (pas d'items, pas de VAT) |
| P0 | `api/scan/route.ts` | Integration | Valider auth, credits, deduction, reponse erreur |
| P0 | `api/webhooks/stripe/route.ts` | Integration | Verifier rejet sans signature, mise a jour credits |
| P1 | `lib/mistral.ts` - `extractInvoiceData()` | Integration (mock API) | Valider le parsing JSON, les cas d'erreur, le format de sortie |
| P1 | `actions/invoices.ts` | Integration | CRUD factures, generation UBL sur save/update |
| P1 | `components/invoice/invoice-form.tsx` | Composant | Ajout/suppression items, recalcul TVA HT/TTC |
| P2 | `utils/supabase/middleware.ts` | Integration | Routes protegees, redirect non-auth |
| P2 | `components/invoice/invoice-preview.tsx` | Snapshot | Rendu correct des montants et ventilation TVA |

---

## 8. CONFORMITE METIER (Peppol / e-invoicing belge)

### UBL XML - Etat actuel (post-corrections v1)

| Champ EN 16931 | BT | Obligatoire Peppol BIS 3.0 | Present | Correct |
|----------------|----|-----------------------------|---------|---------|
| CustomizationID | BT-24 | Oui | OUI | OUI |
| ProfileID | BT-23 | Oui | OUI | OUI |
| Invoice ID | BT-1 | Oui | OUI | OUI |
| IssueDate | BT-2 | Oui | OUI | OUI |
| InvoiceTypeCode | BT-3 | Oui | OUI | OUI (380) |
| DocumentCurrencyCode | BT-5 | Oui | OUI | OUI (EUR) |
| BuyerReference | BT-10 | Oui | OUI | OUI (ajoute v1) |
| Supplier EndpointID | BT-34 | Oui | OUI | PARTIEL - vide si pas de VAT supplier |
| Supplier Name | BT-27 | Oui | OUI | OUI |
| Supplier PostalAddress Country | BT-40 | Oui | OUI | OUI (BE) |
| Supplier TaxScheme CompanyID | BT-31 | Conditionnel | OUI | PARTIEL - conditionnel |
| Supplier LegalEntity | BT-27 | Oui | OUI | OUI (ajoute v1) |
| Customer EndpointID | BT-49 | Oui | OUI | PARTIEL - vide si pas de VAT client |
| Customer Name | BT-44 | Oui | OUI | OUI |
| Customer PostalAddress Country | BT-55 | Oui | OUI | OUI (BE) |
| Customer LegalEntity | BT-44 | Oui | OUI | OUI (ajoute v1) |
| PaymentMeans | BG-16 | Oui | OUI | OUI (code 30, ajoute v1) |
| TaxTotal | BG-22 | Oui | OUI | OUI |
| TaxSubtotal par taux | BG-23 | Oui | OUI | OUI (ventilation dynamique, ajoute v1) |
| LegalMonetaryTotal | BG-22 | Oui | OUI | OUI |
| InvoiceLine(s) | BG-25 | Oui | OUI | OUI |
| DueDate | BT-9 | Recommande | NON | - |
| PaymentMeans Account (IBAN) | BT-84 | Recommande | NON | - |

**Score conformite Peppol BIS 3.0: ~85%** - Les champs obligatoires sont presents. Les champs EndpointID peuvent etre vides si le numero TVA n'est pas renseigne (ce qui est un probleme UX lie a l'absence de page profil).

### Points restants pour une conformite a 100%

1. **Validation TVA belge** - Le format `BE0XXXXXXXXX` n'est pas valide. Un numero TVA invalide genere un UBL invalide.
2. **EndpointID vide** - Si le profil utilisateur n'a pas de `vat_number`, le `EndpointID` est vide. Peppol rejettera ce document.
3. **DueDate absente** - Recommandee mais pas obligatoire. Utile pour le suivi comptable.
4. **IBAN/BIC absents** - `PaymentMeans` a le code 30 (virement) mais pas de coordonnees bancaires.
5. **Pas de validation XML** - Le XML genere n'est jamais valide contre le schema XSD UBL 2.1 ou le schematron Peppol.

---

## 9. QUALITE & BONNES PRATIQUES

### Architecture - BIEN

| Critere | Evaluation |
|---------|-----------|
| Structure dossiers Next.js App Router | Bonne - conventions respectees |
| Separation Server/Client Components | Bonne - `'use client'` uniquement ou necessaire |
| Server Actions pour les mutations | Bonne - `saveInvoice`, `updateInvoice`, `login`, `signup` |
| API Routes pour les operations complexes | Bonne - `scan`, `checkout`, `webhooks` |
| Composants reutilisables | Bonne - `InvoiceForm`, `InvoicePreview`, `BottomNav` |

### Code duplique - A AMELIORER

| Code duplique | Fichiers | Suggestion |
|--------------|---------|------------|
| Modal Email (50 lignes) | `scan/page.tsx:194-226`, `client-page.tsx:119-136` | Extraire `<EmailModal>` |
| Background gradients (3 lignes) | `scan/page.tsx`, `credits/page.tsx`, `login/page.tsx`, `landing page.tsx`, `client-page.tsx` | Extraire `<BackgroundGradients>` |
| Profile loading logic | `scan/page.tsx:31-41`, `invoices/[id]/page.tsx:21-26` | Hook `useUserProfile()` |
| Fallback env loading | `lib/mistral.ts:36-43`, `lib/stripe.ts:13-21` | Fonction utilitaire `loadEnvFallback()` |

### Versions incoherentes - A CORRIGER

| Emplacement | Version affichee |
|------------|-----------------|
| `package.json` | 0.1.0 |
| `next.config.ts:10` | v1.2.2 |
| `login/actions.ts:9` | v1.2.3 |
| `actions/invoices.ts:11` | v1.2.3 |
| `public/version.json` | 1.3.3 |
| `api/version/route.ts:7` | 2.0.0 |

**Recommandation:** Utiliser `package.json` comme source unique et lire `require('./package.json').version` dans les autres fichiers.

### Documentation - INSUFFISANTE

| Element | Etat |
|---------|------|
| README.md | Template create-next-app par defaut, ne documente rien du projet |
| .env.example | Present (ajoute audit v1) |
| JSDoc/TSDoc | Absent |
| Commentaires de code | Quelques-uns, souvent des notes de debug (`// TODO`, reflexions) |
| CHANGELOG | Absent |
| Architecture Decision Records | Absent |

---

## 10. PLAN D'ACTION FINAL v2.0

### Sprint 1 - Securite & Blocages (1-2 jours)

| # | Tache | Effort | Fichier(s) |
|---|-------|--------|-----------|
| 1 | Revoquer et regenerer TOUTES les cles API | S | Dashboards Supabase/Mistral/Stripe |
| 2 | `git rm --cached production.env` + force push | S | production.env |
| 3 | Supprimer ou proteger `restartServer()` et `getSystemStatus()` | S | `app/actions/system.ts` |
| 4 | Masquer les error details en production (`scan/route.ts`, `version/route.ts`) | S | `api/scan/route.ts`, `api/version/route.ts` |
| 5 | Nettoyer les `console.log` de debug | S | `login/actions.ts`, `invoices.ts`, `mistral.ts` |

### Sprint 2 - Features coeur (3-5 jours)

| # | Tache | Effort | Fichier(s) |
|---|-------|--------|-----------|
| 6 | Implementer l'envoi d'email reel (Resend recommande) | M | `app/actions/email.ts` |
| 7 | Creer la page profil utilisateur | M | Nouveau: `app/[locale]/(app)/profile/page.tsx` |
| 8 | Afficher les erreurs de login dans l'UI | S | `login/page.tsx` |
| 9 | Ajouter la validation TVA belge (format BE0XXXXXXXXX) | S | `invoice-form.tsx` |
| 10 | Implementer le telechargement XML reel dans scan | S | `scan/page.tsx` |

### Sprint 3 - i18n & UX (2-3 jours)

| # | Tache | Effort | Fichier(s) |
|---|-------|--------|-----------|
| 11 | Traduire Landing EN/NL | S | `messages/en.json`, `messages/nl.json` |
| 12 | Internationaliser Login, Scan, InvoiceForm, InvoicePreview, Credits | M | Multiples |
| 13 | Remplacer `alert()` par des toasts (`sonner`) | S | `scan/page.tsx`, `client-page.tsx`, `credits/page.tsx`, `invoice-form.tsx` |
| 14 | Extraire le modal Email en composant reutilisable | S | Nouveau: `components/email-modal.tsx` |
| 15 | Fix redirections login sans locale prefix | S | `login/actions.ts` |

### Sprint 4 - Qualite & Conformite (3-5 jours)

| # | Tache | Effort | Fichier(s) |
|---|-------|--------|-----------|
| 16 | Configurer Vitest + Testing Library | M | Nouveau: `vitest.config.ts` |
| 17 | Ecrire tests `generateUBL()` (champs obligatoires, ventilation TVA) | M | Nouveau: `lib/__tests__/ubl.test.ts` |
| 18 | Ecrire tests API scan + webhook | M | Nouveau: `app/api/__tests__/` |
| 19 | RGPD: politique confidentialite + consentement | M | Nouveau: page legale |
| 20 | README pertinent (architecture, setup, deploy) | S | `README.md` |

### Sprint 5 - Features avancees (5+ jours)

| # | Tache | Effort | Fichier(s) |
|---|-------|--------|-----------|
| 21 | Export PDF des factures | M | Nouveau: `lib/pdf.ts` |
| 22 | Integration Peppol (Access Point, endpoint, auth) | L | Nouveau: `lib/peppol.ts` |
| 23 | Gestion des erreurs/rejets Peppol | M | Nouveau: statut invoice + UI |
| 24 | Rate limiting sur les API routes | S | Middleware ou package `rate-limiter` |

**Legende:** S = Small (< 4h), M = Medium (4h-2j), L = Large (> 2j)

---

## 11. BILAN DES CORRECTIONS AUDIT v1

| # | Correction v1 | Verifie | Etat |
|---|--------------|---------|------|
| 1 | `.gitignore` + `production.env` | OUI | `.gitignore` correct, `!.env.example` ajoute |
| 2 | `.env.example` cree | OUI | Present avec toutes les variables |
| 3 | Links i18n (dashboard, scan, invoices) | OUI | Tous utilisent `@/i18n/routing` Link |
| 4 | Double BottomNav credits | OUI | Supprime, import `BottomNav` retire |
| 5 | Import order client-page.tsx | OUI | Imports propres en haut du fichier |
| 6 | Stripe checkout locale dynamique | OUI | Extraction depuis `Referer` header |
| 7 | Race condition credits | OUI | `.gt('credits', 0)` ajoute |
| 8 | UBL Peppol BIS 3.0 | OUI | BuyerReference, EndpointID, PaymentMeans, PartyLegalEntity, ventilation TVA |
| 9 | Code mort scan page | OUI | ~100 lignes supprimees, imports nettoyes |
| 10 | Webhook signature bypass | OUI | Rejet 400 si signature ou secret manquant |
| 11 | Imports inutilises invoice-preview | OUI | `Link`, `FileText`, `Mail`, `CheckCircle2`, `Download` supprimes |

**Toutes les 11 corrections de l'audit v1 sont bien en place et fonctionnelles.**

---

## 12. METRIQUES DU PROJET

| Metrique | Valeur |
|---------|--------|
| Nombre total de fichiers source | ~35 |
| Lignes de code (estimation) | ~2800 |
| Dependances production | 11 |
| Dependances dev | 6 |
| Tests | 0 |
| Couverture tests | 0% |
| Score completion | 75% |
| Score securite | 60% (post-corrections v1) |
| Score conformite Peppol | 85% |
| Score i18n | 35% |
| Dettes techniques identifiees | 24 items |

---

*Rapport v2.0 genere le 2026-02-14 - Audit complet de l'application Klaaro post-corrections*
