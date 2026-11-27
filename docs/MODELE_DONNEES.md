# SIIR! — Modèle de données

Ce document décrit **les données utilisées aujourd'hui** par la version de test (web), puis **le modèle cible** pour la production (Firebase).

## 1. Où sont stockées les données aujourd'hui

| Mode | Stockage | Partage |
|---|---|---|
| Démo (liens GitHub Pages) | Un seul objet JSON dans le `localStorage` du navigateur (clé `siir-demo-db-v2`, ou `siir-demo-db-v2-gmaps` avec Google Maps) | Entre les onglets d'un même navigateur |
| Firebase (prêt, pas encore activé) | Le même objet JSON dans **un seul document** Firestore `siir/state` | Entre tous les téléphones connectés |
| App native (`mobile/`) | `AsyncStorage` du téléphone (clé `siir:v1`) | Aucun : données locales |

Les « tables » ci-dessous sont donc des **listes à l'intérieur d'un même objet**. En production, chacune deviendra une collection Firestore séparée (voir §4).

Les positions sont stockées en coordonnées internes `x, y` (1 unité ≈ 18,5 m), convertibles en latitude/longitude (`w2ll` / `ll2w`).

## 2. Schéma

```mermaid
erDiagram
  ACCOUNTS ||--o| DRIVERS : "devient chauffeur (owner = phone)"
  ACCOUNTS ||--o{ RIDES : "commande (riderPhone)"
  DRIVERS ||--o{ RIDES : "effectue (driverId)"
  RIDES ||--o{ OFFERS : "reçoit"
  RIDES ||--o{ CHAT : "contient"
  DRIVERS ||--o{ SUB_PAYMENTS : "paie (driverId)"
  PROMOS ||--o{ RIDES : "appliqué (promo)"
  ZONES }o--o{ RIDES : "majoration au départ"
  ACCOUNTS ||--o{ TICKETS : "ouvre"
```

## 3. Tables actuelles

### accounts — comptes utilisateurs (un compte = passager + chauffeur possible)
| Champ | Type | Description |
|---|---|---|
| `phone` | texte (9 chiffres) | **Identifiant unique**, ex. `661234567` (+212) |
| `first`, `last` | texte | Prénom, nom |
| `email` | texte | Facultatif |
| `photo` | image (data URL JPEG 192×192) | Photo de profil |
| `createdAt` | date (ms) | Date d'inscription |

### riders — liste des passagers (affichage admin)
`n` (nom), `phone`, `trips` (nb de courses), `rating`, `status` (`active` / `suspended`), `since` (AAAA-MM).

### drivers — chauffeurs
| Champ | Type | Description |
|---|---|---|
| `id` | texte | `d1…d12` (démo), `u<téléphone>` (comptes réels) |
| `owner` | texte | Téléphone du compte propriétaire (vide = chauffeur simulé) |
| `n`, `phone`, `photo` | texte | Identité |
| `cin`, `permis` | texte | N° de CIN et de permis |
| `car`, `plate` | texte, [3 textes] | Véhicule, plaque marocaine `[12345, أ, 6]` |
| `cats` | liste | Catégories : `eco`, `comfort`, `femme`, `xl`, `moto`, `black` (Siir VIP), `colis` |
| `status` | énuméré | `none` → `pending` → `approved` / `suspended` |
| `docs` | objet | Pour chaque document (`cin`, `permis`, `carte`, `assurance`, `vtc`, `casier`) : `ok` / `review` / `missing` |
| `online`, `x`, `y` | booléen, nombres | Disponibilité et position |
| `rating`, `trips`, `earnToday` | nombres | Note, nb de courses, gains du jour |
| `sub` | objet | Abonnement : `status`, `plan` (`week`/`twoWeeks`/`month`), `method`, `expiresAt` |
| `prefs` | objet | Réglages : `auto`, `dest`, `sim`, `sounds`, `bonusGoal`, `bonusDone` |

### rides — courses
| Champ | Type | Description |
|---|---|---|
| `id` | texte | `R` + code |
| `origin` | énuméré | `rider` (vraie demande), `simrider` (demande simulée pour le chauffeur), `hist` (historique démo) |
| `riderName`, `riderPhone`, `riderRating`, `riderTrips` | — | Passager |
| `pickup`, `stop`, `dest` | `{n, x, y}` | Départ, arrêt facultatif, destination |
| `cat`, `km`, `min` | — | Catégorie, distance, durée |
| `base` | nombre (DH) | **Prix conseillé** |
| `price` | nombre (DH) | **Prix final** (offre du passager ou proposition acceptée) |
| `surge`, `promo`, `payment` | — | Majoration, code promo, `cash` |
| `status` | énuméré | `scheduled`, `searching`, `accepted`, `arrived`, `ongoing`, `completed`, `cancelled` |
| `driverId`, `dstart`, `etaMin` | — | Chauffeur retenu, sa position de départ, délai d'arrivée |
| `pin` | 4 chiffres | Code de sécurité donné au chauffeur |
| `offers` | liste | Propositions des chauffeurs (voir ci-dessous) |
| `chat` | liste | Messages `{from: rider/driver, txt, t}` |
| `declined` | liste | Chauffeurs ayant refusé |
| `t` | objet | Horodatages : `created`, `phase`, `done`, `at` (course planifiée) |
| `rating`, `tip`, `tags`, `rated` | — | Évaluation par le passager |

**offers** (dans une course) : `id`, `driverId`, `price`, `at` (= accepte le prix du passager), `t` (envoi), `status` (`pending`, `accepted`, `declined`, `expired` après 10 s), `sim`, `eta`.

### subPayments — paiements d'abonnement chauffeur
`id`, `driverId`, `plan`, `method` (`cmi`, `virement`, `wafacash`), `amount` (180 / 350 / 650 DH), `ref` (`SIIR-123456`), `at`, `status` (`pending`, `paid`, `rejected`), `paidAt`.

### promos — codes promo
`code` (**unique**), `type` (`percent` / `fixed`), `value`, `max` (plafond DH), `active`, `uses`, `desc`.

### zones — zones de majoration
`id`, `n` (nom), `x`, `y`, `r` (rayon), `m` (coefficient, ex. 1.3).

### tickets — support
`id`, `from`, `role` (Passager / Chauffeur), `subj`, `body`, `status` (`ouvert`, `encours`, `resolu`), `t`.

### Réglages (objets uniques)
- `pricing` : pour chaque catégorie `{base, km, min, minFare}` (DH).
- `bidding` : `{on, riderPct, driverPct, step}` — négociation du prix.
- `smsLog` : derniers SMS envoyés `{to, kind, t}`.
- `me` : préférences de l'appareil (Maison, Travail, contacts d'urgence, réglages de sécurité).

### Catalogues fixes (dans le code)
`CATS` (catégories), `PLANS` (formules d'abonnement), `PLACES` (lieux de Casablanca), `FLEET` (voitures Siir Drive), `SUBM` (moyens de paiement), `CITIES` (app native).

## 4. Modèle cible pour la production (Firestore)

Un document par élément, et chaque utilisateur ne lit que ce qui le concerne.

| Collection | Document | Qui peut lire | Qui peut écrire |
|---|---|---|---|
| `users/{uid}` | Profil (nom, téléphone, photo) | Lui-même ; nom + photo visibles par le chauffeur pendant une course | Lui-même (sauf `role`, `status`) |
| `drivers/{uid}` | Profil public chauffeur (nom, photo, véhicule, note) | Passagers d'une course en cours | Serveur uniquement pour `status`, `sub` |
| `drivers/{uid}/private/kyc` | CIN, permis, documents | Le chauffeur et les admins | Le chauffeur (dépôt), les admins (validation) |
| `rides/{rideId}` | Course | Passager et chauffeur concernés, admins | Serveur (Cloud Functions) pour les changements de statut et de prix |
| `rides/{rideId}/offers/{offerId}` | Proposition | Passager de la course, chauffeur auteur | Chauffeur (création, dans les limites), serveur (statut) |
| `rides/{rideId}/messages/{id}` | Chat | Passager et chauffeur de la course | Passager et chauffeur de la course |
| `payments/{id}` | Paiement d'abonnement | Le chauffeur, les admins | Serveur (CMI) et admins (virement/Wafacash) |
| `driverLocations/{uid}` | Position en direct (avec geohash) | Serveur ; passager pendant la course | Le chauffeur |
| `config/pricing`, `config/bidding`, `zones/{id}`, `promos/{code}` | Réglages | Tous | Admins |
| `tickets/{id}` | Support | Auteur, admins | Auteur (création), admins |
| Cloud Storage `photos/`, `kyc/` | Photos et documents | Selon les règles ci-dessus | Propriétaire |

Les admins sont identifiés par un **rôle sur le serveur** (Firebase custom claims), pas par une liste dans la page.
