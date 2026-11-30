# Shop API — NestJS + MySQL + Docker + Swagger

API REST e-commerce (TP guidé) : catégories, produits, clients, commandes.

## Modèle de données

```
categories 1──N products
clients    1──N customer_orders
customer_orders 1──N order_items N──1 products
```

`order_items` est la table intermédiaire (N-N enrichie) : elle stocke la `quantity` et le `unitPrice` figé au moment de la commande.

## Démarrage

### Option A — tout dans Docker

```bash
docker compose up -d --build
```

Swagger UI : http://localhost:3000/api — OpenAPI JSON : http://localhost:3000/api-json

### Option B — API en local, MySQL dans Docker

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run start:dev
```

## Endpoints

| Ressource    | Routes                                              |
|--------------|-----------------------------------------------------|
| `/categories`| GET, GET :id, POST, PATCH :id, DELETE :id           |
| `/products`  | GET (`?categoryId=&search=`), GET :id, POST, PATCH :id, DELETE :id |
| `/clients`   | GET, GET :id (avec commandes), POST, PATCH :id, DELETE :id |
| `/orders`    | GET (`?clientId=`), GET :id, POST — pas de suppression |

### Création d'une commande (atomique)

`POST /orders`

```json
{ "clientId": 1, "items": [{ "productId": 1, "quantity": 2 }] }
```

Dans une seule transaction : verrouillage des produits (`SELECT … FOR UPDATE`), vérification du stock (409 si insuffisant), prix figé dans `unitPrice`, décrément du stock, calcul du `total`. Toute erreur déclenche un ROLLBACK : ni commande, ni baisse de stock.

## Question 1 — ports et volume

- **`3307:3306`** : `hôte:conteneur`. MySQL écoute sur 3306 *dans* le conteneur ; Docker le publie sur le port 3307 de la machine hôte. On utilise 3307 pour éviter un conflit avec un MySQL déjà installé en local sur 3306. Depuis l'hôte (NestJS en local) : `localhost:3307`. Entre conteneurs Compose, on utilise `db:3306`.
- **Volume `mysql_data`** : volume nommé monté sur `/var/lib/mysql`. Les données survivent à `docker compose down` / à la recréation du conteneur ; seul `docker compose down -v` les supprime.

## Notes

- `synchronize: true` : uniquement pour le TP (migrations en production).
- Identifiants Docker/`.env` : exclusivement pour le TP.
- Le projet est en ESM : les propriétés de relation des entités utilisent `Relation<T>` pour éviter les erreurs d'imports circulaires.

## Scripts

`npm run build` · `npm run start:dev` · `npm run lint` · `npm test`
