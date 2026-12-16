# Sandro Store — démo catalogue client (privée)

Vitrine statique mobile d'abord, en créole haïtien naturel, pour montrer à Georges le parcours
« trouver un article → choisir pointure/quantité → ajouter au panier → brouillon WhatsApp à copier ».

**Démo uniquement** : aucun tableau de bord, aucun compte, aucun paiement, aucune commande réelle,
aucun envoi de message, aucun déploiement public. Les prix et stocks sont des exemples fictifs.

## Lancer localement

Depuis ce dossier (`demos/sandro-store/site/`) :

```bash
python3 -m http.server 8766
```

Ouvrir <http://127.0.0.1:8766/>. Fonctionne aussi sous un sous-chemin (tous les chemins sont relatifs) :
par exemple servir `demos/sandro-store/` et ouvrir `/site/`.

Aucun build, aucune dépendance externe, aucun appel réseau hors des fichiers locaux.

## Tests

```bash
node --test tests/*.test.cjs
```

Tests navigateur (Playwright + Chrome, hors dépôt) couvrant : recherche/filtres combinés, pointure
et disponibilité par variante, fiche + galerie avant/arrière, quantités bornées, limite de stock,
récapitulatif et message généré, copie, clavier/Échap et retour du focus, URL de fiche et
rechargement, erreur image (fallback) et erreur data (recharger), 360/390/1280 px sans débordement.

## Structure

```
index.html                 structure, vues grille + fiche, dialogues message et zoom
styles.css                 direction artistique (noir charbon, or champagne, ivoire)
core.js                    logique pure testable (normalisation, filtres, stock, message)
app.js                     rendu dynamique, routage par hash, panneaux, copie
data/catalogue.demo.json   copie du jeu d'essai fourni (source : ../catalogue.demo.json)
media/                     7 WebP fournis (copiés depuis ../media/)
tests/core.test.cjs        tests unitaires Node (filtres, stock, message simple et panier)
captures/                  captures 390 et 1280 px (catalogue, fiche, panier, message)
```

## Données

- `data/catalogue.demo.json` est la copie conforme de `../catalogue.demo.json` (six articles,
  variantes et stocks fictifs). Un seul jeu de données alimente grille, fiche et message.
- `whatsapp` reste `null` : aucun lien `wa.me` n'est généré, aucun destinataire.
- Le stock n'est jamais chargé ailleurs que dans ce JSON d'exemple.
- Les tailles visibles sur certaines photos ne sont pas confirmées par le vendeur.
- Les photos ne sont ni modifiées ni recadrées par le code ; le filigrane de la paire rouge reste.
- `references/reference-identite.webp` n'est pas inclus dans le site (moodboard interne).

## Limites connues

- Démo de travail : aucun ajout au portfolio, aucun partage au commerçant, aucune campagne. Un aperçu public a été publié à la demande de Georges pour test : https://gincoder509-art.github.io/sandro-store-demo/
- Panier local uniquement (localStorage `sandro-panye-v1`, repli mémoire si stockage indisponible),
  précalculs automatiques par ligne et total général ; aucune synchronisation serveur, aucun compte.
- Pas de PWA ni promesse de fonctionnement hors connexion ; comportement hors ligne non testé.
- Le bouton « Prepare mesaj WhatsApp la » n'ouvre aucun WhatsApp : il prépare le texte et le
  bouton « Kopye mesaj la » tente le presse-papiers avec sélection manuelle en repli.
- Les données restent fictives tant que les vrais tarifs, stocks et conditions ne sont pas confirmés
  par la boutique ; l'en-tête et chaque fiche portent la mention « Demo • Pri ak stock pou egzanp ».
- L'aperçu public n'était pas prévu par le brief initial ; il a été déployé sur demande explicite de Georges et peut être retiré à tout moment.
