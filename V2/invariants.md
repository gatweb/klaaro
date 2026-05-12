Voici les invariants mathématiques qu'aucune facture Klaaro ne doit jamais violer :
Invariants par ligne d'article
Pour chaque ligne (item) :
  ligne.total_ht = ligne.quantite × ligne.prix_unitaire_ht
  ligne.tva_montant = ligne.total_ht × (ligne.tva_taux / 100)
  ligne.total_ttc = ligne.total_ht + ligne.tva_montant
Invariants au niveau facture
Pour la facture entière :
  facture.total_ht = SUM(toutes les ligne.total_ht)
  facture.total_tva = SUM(toutes les ligne.tva_montant)  
  facture.total_ttc = facture.total_ht + facture.total_tva
  facture.total_ttc = facture.total_ht × (1 + tva_moyenne_pondérée)
Invariants Peppol BIS 3.0 spécifiques
- Tous les montants en EUR à 2 décimales (max)
- Arrondis : half-up (0.005 → 0.01, pas 0.00)
- Pas de TVA négative sur une ligne
- Date de facture <= date du jour
- Date d'échéance >= date de facture
- N° TVA fournisseur format BExxxxxxxxxx (10 chiffres) ou autre format EU
- Devise unique sur la facture (pas de mix EUR/USD)

