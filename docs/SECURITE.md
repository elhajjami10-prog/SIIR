# SIIR! — Audit de sécurité

**Périmètre :** version web de test (`src/siir.html`, GitHub Pages), application native (`mobile/`), déploiement GitHub Actions, configuration Google Maps et Firebase prévue.

**Conclusion :** la version actuelle est une **démonstration** : elle convient pour montrer le produit, **pas pour de vrais utilisateurs**. Toute la logique (prix, abonnements, validation des chauffeurs, accès admin) s'exécute sur le téléphone. Une personne qui sait utiliser les outils du navigateur peut donc tout modifier. Ce n'est pas un défaut de programmation : c'est l'absence de serveur. La correction passe par Firebase et des Cloud Functions, avant toute ouverture au public.

## Ce qui est correct
- **Injection de code (XSS)** : les textes saisis (noms, messages, adresses, tickets, plaques, codes promo) sont neutralisés avant affichage (`esc()`, notifications comprises). Les photos sont contrôlées avant affichage (seulement des images JPEG/PNG/WebP encodées).
- **Liens externes** (Google Maps, Waze, téléphone) : construits uniquement à partir de nombres, sans risque de redirection.
- **Clé Google Maps** : limitée au site `elhajjami10-prog.github.io`.
- **Code de vérification (mode démo)** : expiration en 5 minutes, 5 essais maximum, renvoi après 30 secondes. En mode Firebase, l'envoi et la vérification sont faits par Google (anti-robot reCAPTCHA).
- **Code PIN** de prise en charge vérifié avant le démarrage de la course.
- **Formulaires** : numéro marocain, e-mail, CIN et plaque contrôlés.
- **Dépendances de l'app native** : 3 alertes « modérées » (`minimatch`, outil de fabrication d'Expo), non exploitables dans l'app.

## Failles et risques

| # | Gravité | Problème | Conséquence | Correction |
|---|---|---|---|---|
| 1 | **Critique** | Accès admin de démo : identifiants écrits dans le code de la page (`admin@siir.ma` / `Siir2026!`), et contrôle fait par le navigateur | N'importe qui peut ouvrir la console admin | Firebase : connexion par SMS et rôle admin **sur le serveur** (custom claims) |
| 2 | **Critique** | Prix, négociation, abonnement actif, statut chauffeur « validé » : tout est décidé par le téléphone | Un chauffeur peut s'activer sans payer, un passager peut fixer un prix hors limites | Cloud Functions : le serveur seul valide les prix, les abonnements et les statuts |
| 3 | **Critique** (mode Firebase pilote) | Règles Firestore : toute personne connectée lit et modifie **toute** la base (document unique `siir/state`) | Fuite de données (téléphones, CIN), modification des données des autres | Modèle cible (`docs/MODELE_DONNEES.md` §4) + règles par propriétaire |
| 4 | Élevée | Mode démo : la « session » est un numéro de téléphone gardé dans le navigateur | On peut se faire passer pour un autre compte en modifiant le stockage local | Firebase Auth (jeton signé par Google) |
| 5 | Élevée | Documents chauffeur (CIN, permis…) : seul le nom du fichier est gardé, aucun contrôle réel | Validation de dossier non vérifiable | Cloud Storage privé + vérification manuelle par l'admin |
| 6 | Élevée | Données personnelles (téléphones, CIN, positions) visibles dans la base partagée | Non conforme à la loi 09-08 (CNDP) | Séparation public / privé, accès minimal, déclaration CNDP, politique de confidentialité |
| 7 | Moyenne | Clé Google Maps sans limitation de services (elle autorise toutes les API Maps) | En cas d'usage abusif, consommation de crédit sur d'autres services | Remettre la limitation aux services utilisés : Maps JavaScript, Places (New), Routes, Geocoding |
| 8 | Moyenne | Le paiement CMI est simulé, et les paiements par virement ou Wafacash sont validés à la main sans pièce justificative | Fraude possible à l'abonnement | Confirmation CMI côté serveur (signature du CMI) ; justificatif obligatoire pour virement/Wafacash |
| 9 | Moyenne | App native : aucune authentification réelle (n'importe quel code à 4 chiffres), données en clair dans le téléphone | Usage hors démo impossible | Brancher Firebase Auth ; ne garder dans le téléphone que des données non sensibles |
| 10 | Faible | Le PIN apparaît en clair pour les passagers simulés (« Démo : PIN = … ») | Aucun pour de vrais passagers | Retirer en production (comme toutes les données simulées) |
| 11 | Faible | Le site publiait tout le dépôt (code de l'app native, scripts) | Exposition inutile, sans secret | **Corrigé** : seuls `index.html`, `manifest.webmanifest` et `assets/` sont publiés |
| 12 | Faible | Les valeurs des variables GitHub (clé Maps, configuration Firebase) apparaissent dans les journaux de déploiement | Ces valeurs sont publiques par nature (présentes dans la page) | Ne jamais mettre de vrai secret dans une *variable* : utiliser les *Secrets* GitHub |

## Avant le lancement public (liste à cocher)
- [ ] Firebase Auth (SMS) pour tous les comptes, admins compris
- [ ] Données découpées par utilisateur + règles Firestore et Storage par propriétaire
- [ ] Cloud Functions pour : attribution des courses, propositions et prix (limites du bidding), statuts, abonnements, paiements
- [ ] Retrait de tout le mode démo : comptes Amine/Youssef, chauffeurs et passagers simulés, mot de passe admin, PIN affiché
- [ ] Clé Google Maps restreinte par service ; clés Android/iOS restreintes à l'application signée
- [ ] Paiement CMI vérifié côté serveur ; justificatifs pour virement/Wafacash
- [ ] Journal des actions admin (qui a validé quoi, quand)
- [ ] Déclaration CNDP, politique de confidentialité, CGU
- [ ] Test d'intrusion par un prestataire avant l'ouverture au public
