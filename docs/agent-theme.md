# Modifier le thème avec un agent

1. Le super-admin crée un jeton pour une boutique (en-tête `x-admin-client: <slug>`) :
   `POST /admin/theme/token {"hours": 24, "can_publish": false}`
2. L'agent lit le thème et la liste des sections : `GET /agent/theme?locale=fr`
   avec `Authorization: Bearer <jeton>`.
3. Il enregistre un brouillon : `PUT /agent/theme {"locale","sections","note"}`.
4. Il vérifie l'aperçu : `<boutique><preview_path>` (lien valable 1 h).
5. Publication : `POST /agent/theme/publish {"locale"}` si le jeton le permet,
   sinon `POST /admin/theme/publish`.
6. Retour arrière : `POST /admin/theme/rollback {"locale","version_id"}`.
   Sans `version_id`, la page d'accueil d'origine revient.

Les sections invalides et les liens non sûrs sont refusés (`utils/theme-schema.ts`).
