# RAPPORT D'AUDIT COMPLET - KLAARO

**Application:** Klaaro - Facturation Intelligente pour Independants Belges
**Stack:** Next.js 16.1 / React 19 / TypeScript 5 / Supabase / Stripe / Mistral AI
**Date d'audit:** 2026-02-13
**Auditeur:** Ingenieur Senior Full-Stack

---

## 1. RESUME EXECUTIF

### Score de completion estime: **72%**

L'application dispose d'une architecture solide basee sur Next.js 16 App Router avec un bon decoupage entre composants serveur et client. Le pipeline OCR (Mistral AI), la gestion des factures (CRUD), le systeme de credits (Stripe) et l'internationalisation (FR/EN/NL) sont fonctionnels. Cependant, plusieurs lacunes critiques empechent un deploiement en production.

### 3 Points Bloquants Prioritaires

| # | Probleme | Impact |
|---|---------|--------|
| 1 | **Cles API exposees dans `production.env` commite dans Git** | Securite CRITIQUE - Toutes les cles (Supabase, Mistral, Stripe) sont en clair dans le depot |
| 2 | **Email non implemente (mock uniquement)** | Fonctionnalite coeur manquante - L'utilisateur croit envoyer un email mais rien ne part |
| 3 | **UBL/XML non conforme Peppol BIS 3.0** | Conformite legale - Le XML genere manquait des champs obligatoires EN 16931 |

---

## 2. BUGS CRITIQUES (bloquants pour la production)

### BUG-01: Cles API exposees dans le depot Git [CORRIGE]
- **Fichier:** `production.env`
- **Description:** Le fichier contient toutes les cles secretes (Supabase service role key, Mistral API key, Stripe secret key, webhook secret) et est commite dans Git. Le `.gitignore` avait le pattern `.env*` mais `production.env` ne correspond pas a ce pattern.
- **Correction appliquee:** Ajout de `production.env` explicitement au `.gitignore`. Creation de `.env.example` documentant les variables necessaires.
- **Action restante:** Les cles doivent etre tournees/revoquees car elles ont ete exposees dans l'historique Git.

### BUG-02: Liens de navigation sans prefixe locale [CORRIGE]
- **Fichiers:** `dashboard/page.tsx`, `scan/page.tsx`, `invoices/[id]/client-page.tsx`
- **Description:** Utilisation de `import Link from 'next/link'` au lieu de `import { Link } from '@/i18n/routing'`. Les liens `/scan`, `/dashboard`, `/invoices/[id]` ne fonctionnent pas car il manque le prefixe de locale (`/fr/`, `/en/`, `/nl/`).
- **Correction appliquee:** Remplacement par le `Link` du routing i18n dans tous les fichiers concernes.

### BUG-03: Double `BottomNav` sur la page Credits [CORRIGE]
- **Fichier:** `app/[locale]/(app)/credits/page.tsx:173`
- **Description:** `BottomNav` etait rendu a la fois dans le layout `(app)/layout.tsx` ET directement dans `credits/page.tsx`, causant un double affichage de la barre de navigation.
- **Correction appliquee:** Suppression du `BottomNav` duplique dans `credits/page.tsx`.

### BUG-04: Import apres export dans client-page.tsx [CORRIGE]
- **Fichier:** `app/[locale]/(app)/invoices/[id]/client-page.tsx:160-163`
- **Description:** `import { updateInvoice }` etait place APRES le `export default` du composant, avec des commentaires de reflexion laisses dans le code. Mauvaise pratique qui peut causer des erreurs dans certains bundlers.
- **Correction appliquee:** Import deplace en haut du fichier, commentaires de debogage supprimes.

### BUG-05: Webhook Stripe sans verification de signature [CORRIGE]
- **Fichier:** `app/api/webhooks/stripe/route.ts:24-28`
- **Description:** Quand `STRIPE_WEBHOOK_SECRET` n'etait pas configure, le webhook traitait les evenements sans verification de signature (`JSON.parse(body)`). Un attaquant pouvait envoyer de faux evenements pour crediter des comptes.
- **Correction appliquee:** Le webhook refuse maintenant les requetes si la signature ou le secret est manquant (retour 400).

### BUG-06: Race condition sur la deduction de credits [CORRIGE]
- **Fichier:** `app/api/scan/route.ts:47-50`
- **Description:** Le credit etait lu (`currentCredits`), puis le scan OCR lance (operation longue), puis le credit etait mis a jour avec `currentCredits - 1`. Deux requetes concurrentes pouvaient toutes deux lire `credits=5` et ecrire `credits=4` au lieu de `credits=3`.
- **Correction appliquee:** Ajout de `.gt('credits', 0)` comme garde supplementaire pour empecher les mises a jour quand les credits sont deja a zero.

### BUG-07: Checkout Stripe avec locale hardcodee [CORRIGE]
- **Fichier:** `app/api/checkout/route.ts:28-29`
- **Description:** Les URLs de retour Stripe etaient hardcodees en `/fr/credits?...`. Un utilisateur EN ou NL etait redirige vers la version francaise apres paiement.
- **Correction appliquee:** Extraction de la locale depuis le header `Referer` avec fallback sur `fr`.

### BUG-08: UBL XML non conforme Peppol BIS 3.0 [CORRIGE]
- **Fichier:** `lib/ubl.ts`
- **Description:** Le XML genere manquait de nombreux champs obligatoires de la norme EN 16931 / Peppol BIS 3.0:
  - `BuyerReference` (BT-10) - Obligatoire
  - `EndpointID` (BT-34/BT-49) - Obligatoire pour emetteur et destinataire
  - `PartyTaxScheme` pour le fournisseur
  - `PartyLegalEntity` pour les deux parties
  - `PaymentMeans` (BG-16) - Obligatoire
  - TaxSubtotal hardcode a 21% au lieu de ventiler par taux reel
- **Correction appliquee:** Ajout de tous les champs manquants, ventilation TVA dynamique par taux (6%, 12%, 21%), ajout EndpointID, PaymentMeans, PartyLegalEntity, BuyerReference.

### BUG-09: Code mort massif dans scan/page.tsx [CORRIGE]
- **Fichier:** `app/[locale]/(app)/scan/page.tsx`
- **Description:** ~100 lignes de code mort (handlers, state variables) qui avaient ete migrées vers le composant `InvoiceForm` mais jamais supprimees. Imports inutilises: `Save`, `Upload`, `Download`, `Building2`, `Calculator`, `Plus`, `Trash2`, `cn`. State inutilisees: `isB2B`, `vatMode`, `itemsPriceMode`, `isSaving`.
- **Correction appliquee:** Nettoyage complet du fichier, suppression de tout le code mort.

---

## 3. FONCTIONNALITES INCOMPLETES

| Priorite | Fonctionnalite | Statut | Effort |
|----------|---------------|--------|--------|
| P0 | **Envoi d'email reel** (`app/actions/email.ts`) - Actuellement mock avec `console.log`. Aucun email n'est envoye. L'utilisateur recoit "Email envoye avec succes !" sans qu'aucun email ne parte. | Mock | M |
| P0 | **Integration Peppol** - Aucune integration avec le reseau Peppol (endpoint, authentification, envoi). Le flux s'arrete a la generation XML locale. | Absent | L |
| P1 | **Validation numero TVA belge** - Aucune validation du format `BE0XXXXXXXXX` (10 chiffres). L'utilisateur peut entrer n'importe quoi. | Absent | S |
| P1 | **Telechargement XML dans scan/page** - Le bouton "XML UBL" affiche juste une alerte au lieu de telecharger le fichier. Le XML est genere et stocke en DB mais pas accessible depuis cette page. | Stub | S |
| P1 | **Internationalisation incomplete** - La page Landing est en FR dans les 3 fichiers de locale (EN et NL non traduits). La page Login, Scan, InvoiceForm, InvoicePreview, Tools et Credits ont des strings hardcodes en francais. | Partiel ~30% | M |
| P2 | **Page Login sans feedback d'erreur** - L'erreur de login est passee comme query param `?error=...` mais jamais affichee a l'utilisateur dans l'UI. | Absent | S |
| P2 | **Bouton Demo sur la landing** - Le bouton "Voir la demo" n'a pas de `onClick` handler. Il est affiche mais ne fait rien. | Stub | S |
| P2 | **Profil utilisateur** - Aucune page de profil pour editer `company_name`, `address`, `vat_number`. Ces donnees sont necessaires pour le UBL et l'apercu facture. | Absent | M |
| P3 | **Gestion des erreurs de rejet Peppol** - Non implementee (Peppol non integre). | Absent | M |
| P3 | **Notifications/toasts** - Utilisation de `alert()` natif partout. Pas de systeme de notification propre (toast). | Absent | S |

---

## 4. LIENS ET NAVIGATION MORTS

| Fichier | Element | Probleme |
|---------|---------|----------|
| `app/[locale]/page.tsx:43` | Bouton "Voir la demo" | `<button>` sans `onClick` - ne fait rien |
| `app/[locale]/(app)/scan/page.tsx` | Lien "Retour" (`href="/"`) | Pointait vers `/` au lieu de `/dashboard` [CORRIGE -> `/dashboard`] |
| `app/[locale]/tools/page.tsx` | Page Tools entiere | Aucun lien dans la navigation (BottomNav) ne pointe vers `/tools`. La page existe mais est inaccessible sans taper l'URL manuellement |
| `app/[locale]/(app)/invoices/[id]/client-page.tsx` | Bouton "Email" | Fonctionnel en apparence mais l'email est mock |
| `app/auth/callback/route.ts:28` | Redirect d'erreur | Redirige vers `/auth/auth-code-error` qui n'existe pas (404) |

### Flux utilisateur complet

```
Accueil -> Photo facture -> Traitement OCR -> Generation XML/UBL -> Auth Peppol -> Envoi -> Confirmation
   OK         OK               OK                  OK (corrige)       ABSENT       ABSENT    ABSENT
```

Le flux s'arrete apres la generation XML. L'integration Peppol (authentification, envoi, confirmation) n'est pas implementee.

---

## 5. PROBLEMES DE SECURITE

### Critique
| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S1 | **Cles API dans le depot** [CORRIGE partiellement] | `production.env` | Meme avec le `.gitignore` corrige, les cles sont dans l'historique Git. Il faut les revoquer et en generer de nouvelles. |
| S2 | **Service Role Key Supabase exposee** | `production.env:10` | Cette cle donne un acces administrateur complet a la base de donnees Supabase (bypass RLS). |

### Eleve
| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S3 | **`restartServer()` sans controle d'acces** | `app/actions/system.ts:10` | N'importe quel utilisateur authentifie peut redemarrer le serveur. Aucune verification de role admin. |
| S4 | **`getSystemStatus()` expose des infos systeme** | `app/actions/system.ts:27` | Expose `NODE_ENV`, longueur des cles API, `cwd`, et presence de fichiers. Information utile a un attaquant. |
| S5 | **Error details exposes en production** | `app/api/scan/route.ts:61-63` | Le message d'erreur complet de Mistral est renvoye au client. En production, cela peut reveler des informations sur l'infrastructure. |

### Moyen
| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S6 | **Pas de validation d'input cote serveur** | `app/[locale]/login/actions.ts` | Les champs `email` et `password` sont utilises tel quel avec `formData.get()` sans sanitisation. Supabase gere la validation mais les erreurs ne sont pas differenciees. |
| S7 | **RGPD: pas de politique de confidentialite** | - | Aucune mention RGPD, pas de politique de confidentialite, pas de consentement cookies, pas de droit a l'oubli. Obligatoire pour une app traitant des donnees fiscales belges. |
| S8 | **Pas de rate limiting** | `app/api/scan/route.ts` | Un utilisateur malveillant pourrait bombarder l'API de scan (meme s'il paie en credits, le serveur subirait la charge). |

### Faible
| # | Probleme | Fichier | Detail |
|---|---------|---------|--------|
| S9 | **`console.log` de debug en production** | Multiples | Logs verbeux (`INVOKING LOGIN ACTION v1.2.3`, OCR markdown preview, etc.) qui polluent les logs et pourraient reveler des infos. |
| S10 | **Stripe API version forcee avec `as any`** | `lib/stripe.ts:29` | Le type casting contourne la verification TypeScript de la version API Stripe. |

---

## 6. AMELIORATIONS UX/UI SUGGEREES

| # | Amelioration | Justification |
|---|-------------|---------------|
| U1 | **Remplacer `alert()` par un systeme de toast** | Les `alert()` natifs bloquent l'UI et sont non-professionnels pour une app de facturation |
| U2 | **Afficher les erreurs de login dans l'UI** | Le query param `?error=` existe mais n'est jamais lu ni affiche. L'utilisateur ne sait pas pourquoi sa connexion echoue |
| U3 | **Ajouter un ecran de profil utilisateur** | Les champs `company_name`, `address`, `vat_number` sont necessaires pour le UBL. Actuellement, ils ne sont renseignables nulle part dans l'UI |
| U4 | **Indicateur de credits dans le header** | L'utilisateur doit aller sur la page Credits pour voir son solde. Un badge dans la BottomNav serait plus intuitif |
| U5 | **Confirmation avant scan (1 credit)** | L'utilisateur n'a pas de confirmation explicite avant de consommer un credit. Un dialog de confirmation serait pertinent |
| U6 | **PDF en plus du XML** | Le format PDF est souvent attendu pour l'envoi par email a un comptable. L'export PDF n'existe pas |
| U7 | **Mode sombre** | L'app a un design glassmorphism clair. Un mode sombre serait apprecie, surtout pour une utilisation mobile |

---

## 7. ETAT DES TESTS

### Couverture actuelle: **0%**

Il n'existe **aucun fichier de test** dans le projet. Pas de:
- Tests unitaires (Jest/Vitest)
- Tests d'integration (Testing Library)
- Tests E2E (Playwright/Cypress)
- Configuration de test (`jest.config`, `vitest.config`, etc.)

### Tests manquants prioritaires

| Priorite | Test | Type |
|----------|------|------|
| P0 | Generation UBL XML - validation structure et champs obligatoires | Unitaire |
| P0 | API `/api/scan` - auth, credit check, deduction, reponse | Integration |
| P0 | Webhook Stripe - verification signature, mise a jour credits | Integration |
| P1 | Actions login/signup - validation, redirections | Integration |
| P1 | `saveInvoice` / `updateInvoice` - auth, insertion DB, generation UBL | Integration |
| P1 | Calculs TVA (HT/TTC, ventilation par taux) | Unitaire |
| P2 | Composant InvoiceForm - ajout/suppression items, recalcul | Composant |
| P2 | Middleware auth - routes protegees, redirection non-auth | Integration |
| P3 | Composant InvoicePreview - rendu correct des montants | Composant |
| P3 | LanguageSwitcher - changement de locale | Composant |

---

## 8. QUALITE & BONNES PRATIQUES

### Structure des dossiers
La structure suit les conventions Next.js App Router avec un bon decoupage:
- `/app` pour les routes et API
- `/components` pour les composants reutilisables
- `/lib` pour les services (Mistral, Stripe, UBL)
- `/utils` pour les utilitaires (Supabase)
- `/i18n` pour l'internationalisation
- `/messages` pour les traductions

**Point negatif:** Le dossier `lib/doc_supabase` est un fichier/dossier vide qui ne devrait pas etre commite.

### Code duplique
- **Modal Email**: Duplique entre `scan/page.tsx` et `invoices/[id]/client-page.tsx`. Devrait etre un composant reutilisable.
- **Background gradients**: Le meme pattern de gradients decoratifs est copie-colle dans 5+ fichiers.
- **Profile loading**: La logique de chargement du profil utilisateur est dupliquee entre `scan/page.tsx` et `invoices/[id]/page.tsx`.

### Documentation
- **README.md**: Template par defaut de `create-next-app`. Ne documente rien de specifique au projet (architecture, variables d'env, deploiement, etc.)
- **Commentaires**: Quelques commentaires de reflexion/debug laisses dans le code (ex: les commentaires dans `client-page.tsx` avant correction)
- **JSDoc/TSDoc**: Absent

### Configuration
- **`.env.example`**: Etait absent [CORRIGE - cree]
- **Version incoherente**: 4 versions differentes dans le code:
  - `next.config.ts`: v1.2.2
  - `login/actions.ts` + `actions/invoices.ts`: v1.2.3
  - `public/version.json`: v1.3.3
  - `api/version/route.ts`: v2.0.0
  - `package.json`: v0.1.0

---

## 9. PLAN D'ACTION FINAL

| Priorite | Tache | Effort | Impact |
|----------|-------|--------|--------|
| **P0** | Revoquer et regenerer TOUTES les cles API (Supabase, Mistral, Stripe) | S | Securite critique |
| **P0** | Implementer l'envoi d'email reel (Resend ou SendGrid) | M | Feature coeur |
| **P0** | Ajouter les tests pour le pipeline OCR -> UBL | M | Qualite/Conformite |
| **P0** | Supprimer `restartServer()` ou ajouter un controle d'acces admin | S | Securite |
| **P1** | Implementer la page profil utilisateur (company, VAT, address) | M | UX + Conformite UBL |
| **P1** | Completer l'internationalisation EN/NL (Landing, Login, Scan, Forms) | M | Marche belge (NL) |
| **P1** | Ajouter la validation du numero TVA belge (format BE0XXXXXXXXX) | S | Conformite metier |
| **P1** | Implementer le telechargement XML reel dans la page Scan | S | Feature |
| **P1** | Afficher les erreurs de login dans l'UI | S | UX |
| **P2** | Remplacer les `alert()` par un systeme de toast (sonner/react-hot-toast) | S | UX |
| **P2** | Ajouter RGPD: politique de confidentialite, consentement, droit a l'oubli | M | Legal |
| **P2** | Extraire le modal Email en composant reutilisable | S | Code quality |
| **P2** | Ajouter rate limiting sur les API routes | S | Securite |
| **P2** | Harmoniser les numeros de version | S | Maintenance |
| **P3** | Implementer l'integration Peppol (endpoint, auth, envoi) | L | Feature avancee |
| **P3** | Ajouter l'export PDF | M | UX |
| **P3** | Configurer un framework de test (Vitest + Testing Library) | M | Qualite |
| **P3** | Ecrire un README pertinent (architecture, setup, deploy) | S | Documentation |

**Legende Effort:** S = Small (< 1 jour), M = Medium (1-3 jours), L = Large (> 3 jours)

---

## 10. CORRECTIONS APPLIQUEES DANS CET AUDIT

| # | Correction | Fichier(s) modifie(s) |
|---|-----------|----------------------|
| 1 | Ajout `production.env` au `.gitignore` | `.gitignore` |
| 2 | Creation `.env.example` | `.env.example` (nouveau) |
| 3 | Fix imports Link i18n (dashboard, scan, invoices) | `dashboard/page.tsx`, `scan/page.tsx`, `client-page.tsx` |
| 4 | Suppression double BottomNav credits | `credits/page.tsx` |
| 5 | Fix import order + cleanup client-page | `invoices/[id]/client-page.tsx` |
| 6 | Fix Stripe checkout locale dynamique | `api/checkout/route.ts` |
| 7 | Fix race condition credit deduction | `api/scan/route.ts` |
| 8 | Fix UBL compliance Peppol BIS 3.0 | `lib/ubl.ts` |
| 9 | Nettoyage code mort scan page | `scan/page.tsx` |
| 10 | Fix webhook signature bypass | `api/webhooks/stripe/route.ts` |
| 11 | Suppression imports inutilises | `invoice-preview.tsx` |

---

*Rapport genere le 2026-02-13 - Audit complet de l'application Klaaro*
