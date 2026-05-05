# OFF Proxy (Deno Deploy)

Petit proxy HTTP qui forwarde les requêtes vers l'API OpenFoodFacts.
Sert à contourner le blocage Cloudflare Workers → OFF (HTTP 525).

## Déploiement (5 minutes)

### 1. Compte Deno Deploy

Va sur https://dash.deno.com/ et connecte-toi avec GitHub (gratuit).

### 2. Installer le CLI

```bash
# WSL / Linux / macOS
curl -fsSL https://deno.land/install.sh | sh

# OU Windows (PowerShell, mais le CLI est aussi dispo en WSL donc pas besoin)
irm https://deno.land/install.ps1 | iex
```

Ajouter Deno au PATH (le script t'indique la ligne à ajouter à `~/.bashrc` / `~/.zshrc`).

### 3. Login + déploiement

```bash
cd "/mnt/c/projets dev/super-frigo/proxy-deno"

# Installer deployctl
deno install -gArf jsr:@deno/deployctl

# Login (ouvre le navigateur)
deployctl login

# Déploiement initial — crée le projet "frigo-off-proxy"
deployctl deploy --prod
```

À la fin tu obtiens une URL type `https://frigo-off-proxy.deno.dev`.

### 4. (Optionnel) Token de protection

Pour éviter que n'importe qui sur internet abuse de ton proxy :

1. Génère un token random : `openssl rand -hex 32`
2. Dans le dashboard Deno Deploy → ton projet → Settings → Environment Variables → ajoute `PROXY_TOKEN=<le_token>`
3. Ajoute la même valeur côté frigo-server (Cloudflare) :
   ```bash
   cd /mnt/c/projets\ dev/super-frigo/workers/frigo-server
   npx wrangler secret put OFF_PROXY_TOKEN
   # colle la valeur
   ```

### 5. Tester

```bash
curl https://frigo-off-proxy.deno.dev/off/3564706738980 | head -c 200
# Si tout va bien → JSON OFF avec status:1, product_name:"Nouilles..."
```

## Variables d'env Deno Deploy

| Nom | Description |
|---|---|
| `PROXY_TOKEN` | (optionnel) Si défini, exige ce header `X-Proxy-Token` sur les requêtes |
