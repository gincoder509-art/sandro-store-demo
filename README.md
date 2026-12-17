# Sandro Store — démo catalogue client (aperçu de test)

Vitrine statique mobile d'abord, en créole haïtien naturel, habillée avec la maquette 06
« Vitrin · Ble » validée par Georges. Elle montre le parcours « trouver un article → choisir
mezi/quantité → ajouter au panier → brouillon WhatsApp à copier ».

**Démo uniquement** : aucun tableau de bord, aucun compte, aucun paiement, aucune commande réelle,
aucun envoi de message. Les prix et stocks sont des exemples fictifs. Un aperçu public de test est
publié à la demande de Georges : https://gincoder509-art.github.io/sandro-store-demo/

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

Tests navigateur (Playwright + Chrome, hors dépôt) couvrant : fidélité et mesures de la maquette 06
à 430 px (header 62 px, hero 384 × 252, palette, grille 1.23fr / 1fr, ordre des cartes,
badges calculés, tailles disponibles), recherche/filtres combinés, sélecteur « Mezi » réel et
accessible (clavier, Échap, clic extérieur), disponibilité par variante, fiche + galerie
avant/arrière, taille conservée dans la fiche et après rechargement, quantités bornées, limite de
stock, panier local et total, récapitulatif et message générés, copie, retour au panier depuis
l'aperçu, clavier/Échap et retour du focus, URL de fiche et rechargement, erreur image (fallback)
et erreur data (recharger), aucune requête tierce, 320/360/390/430/1280 px sans débordement.

## Structure

```
index.html                 structure, vues grille + fiche, dialogues message et zoom
styles.css                 direction artistique 06 « Vitrin · Ble » (papier #f3f4f5, encre #132234, accent #1648ad)
core.js                    logique pure testable (normalisation, filtres, stock, message)
app.js                     rendu dynamique, routage par hash, panneaux, copie
data/catalogue.demo.json   copie du jeu d'essai fourni (source : ../catalogue.demo.json)
media/                     7 WebP fournis (copiés depuis ../media/)
tests/core.test.cjs        tests unitaires Node (filtres, stock, message simple et panier)
captures/                  captures 390/430/1280 px, comparaison 430 px avec la référence 06 (privée)
```

## Données

- `data/catalogue.demo.json` est la copie conforme de `../catalogue.demo.json` (six articles,
  variantes et stocks fictifs). Un seul jeu de données alimente grille, fiche et message.
- `whatsapp` contient le numéro confirmé par Georges pour les commandes : `50932249137` (+509 32 24 9137). Le lien `wa.me` ouvre WhatsApp avec le message prérempli ; rien n'est envoyé automatiquement.
- Le stock n'est jamais chargé ailleurs que dans ce JSON d'exemple.
- Les tailles visibles sur certaines photos ne sont pas confirmées par le vendeur.
- Les photos ne sont ni modifiées ni recadrées par le code ; le filigrane de la paire rouge reste.
- `references/reference-identite.webp` n'est pas inclus dans le site (moodboard interne).

## Limites connues

- Démo de travail : aucun ajout au portfolio, aucun partage au commerçant, aucune campagne. Un aperçu public de test a été publié à la demande de Georges : https://gincoder509-art.github.io/sandro-store-demo/
- La fidélité visuelle à la maquette 06 est vérifiée à 430 px CSS par comparaison côte à côte avec la référence approuvée (`../design-06/06-Boutique-contemporaine.webp`), sans publier cette référence privée sur GitHub Pages.
- Les deux derniers articles (tenis rouge, chemise verte) complètent le catalogue sous les quatre produits montrés dans la maquette, conformément à la consigne de la maquette 06.
- Panier local uniquement (localStorage `sandro-panye-v1`, repli mémoire si stockage indisponible),
  précalculs automatiques par ligne et total général ; aucune synchronisation serveur, aucun compte.
- Pas de PWA ni promesse de fonctionnement hors connexion ; comportement hors ligne non testé.
- Le bouton « Prepare mesaj WhatsApp la » prépare le texte ; « Ouvri WhatsApp » ouvre le chat du
  numéro confirmé avec ce texte prérempli (l'utilisateur presse lui-même Envoyer) et « Kopye mesaj la »
  copie le texte, avec sélection manuelle en repli.
- Les données restent fictives tant que les vrais tarifs, stocks et conditions ne sont pas confirmés
  par la boutique ; l'en-tête et chaque fiche portent la mention « Demo • Pri ak stock pou egzanp ».
- L'aperçu public n'était pas prévu par le brief initial ; il a été déployé sur demande explicite de Georges et peut être retiré à tout moment.
