# Klaaro — Cards Access Points partenaires

## Section UI : "Envoyez votre facture via votre Access Point"

### Texte d'intro de la section

```
Votre facture est prête au format Peppol. Choisissez votre Access Point 
pour l'envoyer.

Pas encore d'Access Point ? On vous explique comment choisir →
```

(Le lien "comment choisir" pointe vers `/help/choose-peppol-ap` détaillée 
plus bas dans ce document)

---

## Card 1 — Billit ⭐ (recommandé)

```
Logo : Billit (rond bleu)
Badge : "Le plus utilisé en Belgique" (badge orange)

Titre : Billit
Sous-titre : Compta + facturation tout-en-un

Description courte :
La plateforme belge de référence avec 120 000+ utilisateurs. 
Idéale si vous avez aussi besoin de gérer votre comptabilité.

Tarif indicatif : à partir de 7,50€/mois

Bouton principal : "Importer dans Billit"
→ Ouvre billit.eu dans un nouvel onglet

Bouton secondaire : "Voir les instructions"
→ Affiche un dropdown avec :

1. Connectez-vous à votre compte Billit (ou créez-en un)
2. Allez dans "Factures de vente" → "Nouvelle facture"
3. Cliquez sur "Importer XML/UBL" 
4. Glissez le fichier .xml que vous venez de télécharger de Klaaro
5. Vérifiez les données et cliquez "Envoyer via Peppol"

Vous n'avez pas encore de compte Billit ?
Créez-le en 5 minutes : billit.be
```

---

## Card 2 — Accountable

```
Logo : Accountable (rond violet/bleu)
Badge : "Recommandé par Securex"

Titre : Accountable
Sous-titre : Spécial indépendants

Description courte :
Pensé pour les indépendants belges. 
Comptabilité, TVA et envoi Peppol intégrés.

Tarif indicatif : à partir de 19€/mois (3 mois offerts via Securex)

Bouton principal : "Importer dans Accountable"
→ Ouvre accountable.eu/fr-be dans un nouvel onglet

Bouton secondaire : "Voir les instructions"
→ Dropdown :

1. Ouvrez Accountable (web ou app mobile)
2. Allez dans "Mes factures" → "Nouvelle"
3. Cliquez "Importer un UBL" 
4. Sélectionnez le fichier .xml téléchargé depuis Klaaro
5. Validez et envoyez via Peppol

Pas encore inscrit ?
Profitez de 3 mois offerts via Securex : 
accountable.eu/fr-be/accountable-x-securex
```

---

## Card 3 — e-invoice.be

```
Logo : e-invoice.be (rond bleu/blanc)
Badge : "Pay-per-use" (badge vert)

Titre : e-invoice.be
Sous-titre : Pay-per-use sans abonnement

Description courte :
Belge, simple, 0,25€ par facture envoyée. 
Idéal si vous facturez peu chaque mois.

Tarif indicatif : 0,25€ par facture (volume discount)

Bouton principal : "Envoyer via e-invoice.be"
→ Ouvre app.e-invoice.be dans un nouvel onglet

Bouton secondaire : "Voir les instructions"
→ Dropdown :

1. Connectez-vous à app.e-invoice.be
2. Cliquez "Nouvelle facture sortante"
3. Onglet "Importer XML/UBL"
4. Uploadez le fichier .xml de Klaaro
5. L'envoi Peppol est automatique

Pas encore de compte ?
Inscription gratuite, KYC en 24-48h : app.e-invoice.be/register
```

---

## Card 4 — Peppol Box

```
Logo : Peppol Box (icône boîte aux lettres)
Badge : "À partir de 5€/mois"

Titre : Peppol Box
Sous-titre : Réception simple par email

Description courte :
Recevez vos factures Peppol directement dans votre boîte mail. 
Envoi disponible à partir du plan Starter.

Tarif indicatif : 5€/mois (Starter) - 25€/mois (Integration)

Bouton principal : "Importer dans Peppol Box"
→ Ouvre peppol-box.be dans un nouvel onglet

Bouton secondaire : "Voir les instructions"
→ Dropdown :

1. Connectez-vous à votre Peppol Box
2. Allez dans "Envoi de factures" → "Import XML"
3. Glissez le fichier .xml depuis Klaaro
4. Confirmez l'envoi

Note : l'envoi nécessite au minimum le plan Starter.
peppol-box.be
```

---

## Card 5 — Odoo

```
Logo : Odoo (couleurs Odoo)
Badge : "Gratuit"

Titre : Odoo
Sous-titre : ERP open-source avec Peppol gratuit

Description courte :
Si vous utilisez déjà Odoo, l'envoi Peppol est inclus 
gratuitement, sans limite.

Tarif indicatif : Gratuit pour Peppol (l'application Odoo facturée à part)

Bouton principal : "Importer dans Odoo"
→ Ouvre odoo.com/electronic-invoicing/belgium dans un nouvel onglet

Bouton secondaire : "Voir les instructions"
→ Dropdown :

1. Ouvrez votre Odoo dans le module Comptabilité
2. Allez dans "Clients" → "Factures"
3. Cliquez "Nouvelle" → "Importer XML"
4. Sélectionnez le fichier .xml de Klaaro
5. Validez : Odoo envoie automatiquement via Peppol

Vous utilisez un autre logiciel comptable Odoo Community ?
Le module Peppol officiel est gratuit dans Odoo Online et Enterprise.
```

---

## Page d'aide complémentaire : `/help/choose-peppol-ap`

### Titre : Quel Access Point Peppol choisir ?

```
Pas tous les Access Points ne se valent. Voici comment choisir 
le bon pour vous, selon votre situation.

🎯 Si vous n'avez aucun outil de comptabilité actuellement
→ Allez sur Accountable (3 mois offerts via Securex) 
   ou Billit (le plus complet)

🎯 Si vous facturez peu (< 10 factures/mois)
→ Allez sur e-invoice.be (pay-per-use, pas d'abonnement)

🎯 Si vous voulez juste recevoir vos factures fournisseurs
→ Allez sur Peppol Box (5€/mois pour la réception)

🎯 Si vous utilisez déjà Odoo
→ Activez l'envoi Peppol (gratuit, déjà inclus)

🎯 Si vous avez un comptable
→ Demandez-lui quel outil il préfère. Beaucoup de comptables 
  belges utilisent Billit ou Yuki.

🎯 Si vous facturez beaucoup à l'international
→ Considérez Storecove (mais ils sont chers, à partir de 3 900€/an)
```

### Tableau comparatif

| Access Point | Frais fixes | Par facture | Idéal pour |
|---|---|---|---|
| Accountable | 19€/mois (3 mois offerts via Securex) | inclus | Indé qui veut tout-en-un |
| Billit | 7,50€/mois | inclus selon plan | PME ou indé organisé |
| e-invoice.be | 0€ ou 200€/an support | 0,25€ | Faible volume, pay-per-use |
| Peppol Box | 5€-25€/mois | inclus selon plan | Réception simple |
| Odoo | 0€ Peppol (Odoo lui-même payant) | gratuit | Utilisateurs Odoo |

### Note importante

```
Klaaro n'est pas affilié à ces Access Points. Nous vous présentons 
les solutions belges les plus utilisées pour vous aider à choisir 
en toute transparence.

Klaaro lui-même ne fait pas l'envoi Peppol pour le moment. 
Cette fonction sera ajoutée dans Klaaro Pro+ (en préparation).
[Bouton] : "Rejoindre la liste d'attente Pro+"
```

---

## Liste d'attente Pro+ — Modal/Page

### Titre

```
🚀 Klaaro Pro+ — Envoi automatique Peppol
```

### Description

```
On travaille sur l'envoi Peppol direct depuis Klaaro, sans passer 
par un autre outil. 

Inscrivez-vous à la liste d'attente : on vous prévient dès que c'est prêt 
et vous bénéficierez d'un tarif de lancement préférentiel.
```

### Formulaire

```
[Email *] _________________________
[Combien de factures envoyez-vous par mois ?]
  ○ Moins de 10
  ○ 10 à 50
  ○ 50 à 200
  ○ Plus de 200

[Quel tarif maximum seriez-vous prêt à payer pour l'envoi automatique 
inclus ?]
  ○ Jusqu'à 14,99€/mois
  ○ Jusqu'à 19,99€/mois
  ○ Jusqu'à 29,99€/mois
  ○ Pas de limite

[Bouton] : Rejoindre la liste d'attente
```

### Confirmation après inscription

```
✅ Vous êtes sur la liste !

Vous serez parmi les premiers informés du lancement de Klaaro Pro+. 
On vous offrira aussi un tarif préférentiel de lancement.

À bientôt 👋
```

---

## Notes pour l'implémentation Cline

### Composants à créer

1. `<APCard provider={...} isRecommended={...} />` : carte cliquable d'un AP
2. `<APInstructions provider={...} />` : dropdown avec instructions step-by-step
3. `<UBLDownloadActions invoice={...} />` : la section avec téléchargement + cards APs
4. `<ProPlusWaitlistModal />` : modal de liste d'attente

### Logos

À récupérer (sources légales) :
- Billit : https://www.billit.eu/ (logo dans footer ou kit presse)
- Accountable : https://www.accountable.eu/fr-be/ (footer)
- e-invoice.be : https://e-invoice.be/ (header)
- Peppol Box : https://www.peppol-box.be/ (header)
- Odoo : https://www.odoo.com (logo bien identifiable)

⚠️ Pour les logos, télécharge-les en SVG si possible, sinon PNG transparent. 
Stocke-les dans `/public/partners/` du repo.

### Liens externes

Tous les liens vers les APs partenaires doivent avoir :
- `target="_blank"`
- `rel="noopener noreferrer"`

### Tracking (à ajouter quand on aura un analytics)

Tracker les clics sur chaque AP pour savoir lesquels sont les plus utilisés.
Plus tard, on pourra négocier des programmes de partenariat avec ceux 
qui drivent du trafic.

### Mises à jour à prévoir

Les tarifs et offres changent. Mets-les dans un fichier 
`config/peppol-providers.ts` plutôt qu'en dur dans les composants, 
pour pouvoir les mettre à jour facilement.

```typescript
// config/peppol-providers.ts
export const PEPPOL_PROVIDERS = [
  {
    id: 'billit',
    name: 'Billit',
    badge: { label: 'Le plus utilisé en Belgique', color: 'orange' },
    isRecommended: true,
    subtitle: 'Compta + facturation tout-en-un',
    description: 'La plateforme belge de référence avec 120 000+ utilisateurs.',
    pricing: '7,50€/mois',
    url: 'https://www.billit.eu/fr-be/',
    logo: '/partners/billit.svg',
    instructions: [
      'Connectez-vous à votre compte Billit (ou créez-en un)',
      'Allez dans "Factures de vente" → "Nouvelle facture"',
      'Cliquez sur "Importer XML/UBL"',
      'Glissez le fichier .xml que vous venez de télécharger de Klaaro',
      'Vérifiez les données et cliquez "Envoyer via Peppol"'
    ],
    signupUrl: 'https://www.billit.be/'
  },
  // ... autres providers
] as const;
```

---

## Ordre suggéré pour Cline ce soir

1. Refactor migration SQL (renommer Storecove → UBL générique)
2. Implémenter le générateur UBL côté serveur (fonction pure, sans dépendance externe)
3. Créer le fichier `config/peppol-providers.ts` avec les données ci-dessus
4. Implémenter `<APCard>` et `<APInstructions>` 
5. Intégrer dans la page facture après génération UBL
6. Implémenter la liste d'attente Pro+ (form + email storage en DB)

Pas urgent : la page `/help/choose-peppol-ap` peut attendre demain.
