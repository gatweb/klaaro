# Klaaro Lab — Runbook & Documentation

**Auteur** : Gat
**Dernière mise à jour** : 5 mai 2026
**Statut** : Cluster Proxmox + Supabase auto-hébergé opérationnels — Cloudflare Tunnel à venir

---

## 📋 Sommaire

1. [Vue d'ensemble de l'architecture](#1-vue-densemble-de-larchitecture)
2. [Inventaire matériel & réseau](#2-inventaire-matériel--réseau)
3. [Étape A — Cluster Proxmox 3 nœuds](#3-étape-a--cluster-proxmox-3-nœuds)
4. [Étape B — DNS Cloudflare](#4-étape-b--dns-cloudflare)
5. [Étape C — VM Supabase auto-hébergée](#5-étape-c--vm-supabase-auto-hébergée)
6. [Étape D — Cloudflare Tunnel (à faire)](#6-étape-d--cloudflare-tunnel-à-faire)
7. [Étape E — Migration data & Klaaro app (à faire)](#7-étape-e--migration-data--klaaro-app-à-faire)
8. [Étape F — Backup Borg vers Hetzner (à faire)](#8-étape-f--backup-borg-vers-hetzner-à-faire)
9. [Pièges rencontrés & solutions](#9-pièges-rencontrés--solutions)
10. [Commandes utiles au quotidien](#10-commandes-utiles-au-quotidien)
11. [Roadmap Klaaro produit](#11-roadmap-klaaro-produit)

---

## 1. Vue d'ensemble de l'architecture

```
                              INTERNET
                                  │
                                  ▼
                          ┌─────────────────┐
                          │   Cloudflare    │  ← DNS klaaro.be (Free plan)
                          │   (proxy ON)    │  ← Cloudflare Tunnel (à venir)
                          └────────┬────────┘
                                   │
                       (tunnel chiffré sortant)
                                   │
                                   ▼
        ┌──────────────────────────────────────────────┐
        │           HOME LAB — Cluster gd-lab          │
        │                                              │
        │  ┌────────────┐ ┌────────────┐ ┌──────────┐  │
        │  │   pve      │ │ pve-node2  │ │pve-node3 │  │
        │  │   .200     │ │   .201     │ │   .203   │  │
        │  │  (master)  │ │            │ │          │  │
        │  ├────────────┤ ├────────────┤ ├──────────┤  │
        │  │ AdGuard    │ │ (libre)    │ │ (libre)  │  │
        │  │ NPM        │ │            │ │          │  │
        │  │ Nextcloud  │ │            │ │          │  │
        │  │ HomeAssist │ │            │ │          │  │
        │  │ Ollama     │ │            │ │          │  │
        │  │ Supabase   │ │            │ │          │  │
        │  │ Cloudflared│ │            │ │          │  │
        │  └────────────┘ └────────────┘ └──────────┘  │
        │                                              │
        │  Storage : sata-storage1T (ZFS, 965 GB)      │
        │  RAM totale : 38.64 GiB                      │
        └──────────────────────────────────────────────┘
                                   │
                                   ▼
                          ┌─────────────────┐
                          │ Hetzner BX11    │  ← Backups Borg (à venir)
                          │ Storage Box     │  3,81€/mois, 1 To
                          └─────────────────┘
```

---

## 2. Inventaire matériel & réseau

### Matériel

| Poste | Modèle | RAM | Rôle |
|---|---|---|---|
| Master | HP ProDesk Mini G3 | ~16 Go | Master cluster + services prod |
| Node 2 | HP ProDesk Mini G3 | ~16 Go | Réservé Klaaro/staging |
| Node 3 | HP ProDesk Mini G3 | ~16 Go | Réservé tests + Ollama |

**RAM totale cluster** : 38.64 GiB (un nœud a peut-être 32 Go, à vérifier au démarrage)
**Storage principal** : `sata-storage1T` ZFS (965 GB utiles) sur le master

### Réseau

| Hôte | IP | Hostname | Rôle |
|---|---|---|---|
| Livebox Orange | 192.168.0.1 | — | Gateway, DHCP |
| Master Proxmox | 192.168.0.200 | `pve` | Master cluster |
| Node 2 Proxmox | 192.168.0.201 | `pve-node2` | Cluster member |
| Node 3 Proxmox | 192.168.0.203 | `pve-node3` | Cluster member |
| AdGuard | 192.168.0.x (LXC 104) | — | DNS local |
| NPM | 192.168.0.x (LXC 103) | — | Reverse proxy |
| Nextcloud | 192.168.0.x (LXC 105) | — | Cloud perso |
| Home Assistant | 192.168.0.x (VM 100) | — | Domotique |
| Ollama | 192.168.0.x (VM 102) | — | LLMs locaux (éteint) |
| **Supabase** | **192.168.0.110 (VM 110)** | `supabase` | **Backend Klaaro** |
| Cloudflared (à venir) | 192.168.0.111 (LXC 111) | `cloudflared` | Tunnel CF |

### Domaines

| Domaine | Cible | Statut |
|---|---|---|
| `klaaro.be` | Hostinger (landing actuelle) | ✅ Cloudflare DNS actif |
| `api.klaaro.be` | VM Supabase via tunnel CF | ⏳ À configurer |
| `app.klaaro.be` | App Klaaro (à venir) | ⏳ À configurer |

### Comptes / Services

| Service | Compte | Plan | Coût |
|---|---|---|---|
| Hostinger | gat@... | Mutualisé | existant |
| Cloudflare | gat@... | Free | 0€ |
| Hetzner Storage Box BX11 | à créer | 1 To | 3,81€/mois |
| Storecove (Peppol API) | à créer | Pay-per-use | ~0,06€/facture |
| Brevo (SMTP) | à créer | Free 300/jour | 0€ |
| OpenRouter | existant | Pay-per-use | variable |

---

## 3. Étape A — Cluster Proxmox 3 nœuds

### Versions & contexte

- Tous les nœuds en **Proxmox VE 9** (Debian 13 Trixie base)
- Cluster nommé `gd-lab`
- Quorum à 3 votes, fonctionne tant que ≥2 nœuds vivants

### Procédure exécutée

#### A.1 — Backups préalables des VMs/LXCs critiques sur le master

Via interface Proxmox : sélection VM/LXC → Backup → Backup now → mode Snapshot, compression ZSTD.

#### A.2 — Réinstallation propre des nœuds 2 et 3

Boot sur ISO Proxmox VE 9.x, install avec :
- Filesystem : ext4 simple disque
- Hostname : `pve-node2.local` / `pve-node3.local`
- IPs : `192.168.0.201/24` et `192.168.0.203/24`
- Gateway : `192.168.0.1`
- DNS : `192.168.0.200` (AdGuard) en primaire

#### A.3 — Configuration des repos no-subscription sur les 3 nœuds

```bash
# Désactiver enterprise repos
echo "" > /etc/apt/sources.list.d/pve-enterprise.list
echo "" > /etc/apt/sources.list.d/ceph-squid.list

# Activer no-subscription
echo "deb http://download.proxmox.com/debian/pve trixie pve-no-subscription" > /etc/apt/sources.list.d/pve-no-subscription.list

# Update
apt update && apt full-upgrade -y
```

⚠️ **Piège** : sur PVE 9, codename Debian = `trixie` (pas `bookworm` comme PVE 8).

#### A.4 — Hostnames uniques

Sur node2 et node3 (l'install par défaut nomme tout `pve`) :

```bash
hostnamectl set-hostname pve-node2  # ou pve-node3
nano /etc/hosts                      # mettre à jour la ligne avec l'IP
systemctl restart pveproxy pvedaemon pvestatd
reboot
```

#### A.5 — Création du cluster sur le master

Via UI : Datacenter → Cluster → Create Cluster
- Cluster Name : `gd-lab`
- Cluster Network : `192.168.0.200`

#### A.6/A.7 — Joindre les autres nœuds

Sur master : Datacenter → Cluster → Join Information → Copy

Sur node2 puis node3 : Datacenter → Cluster → Join Cluster
- Coller le bloc info
- Password = mdp **root du master**, pas du nœud local

⚠️ L'interface se déconnecte ~30s pendant le join. Normal.

#### A.8 — Vérification

```bash
pvecm status
```

Attendu :
```
Quorate:          Yes
Total votes:      3
Quorum:           2
Membership: 3 nodes (.200 local, .201, .203)
```

---

## 4. Étape B — DNS Cloudflare

### Migration de klaaro.be vers Cloudflare

1. Création compte Cloudflare → 2FA activée immédiatement
2. Add a site → `klaaro.be` → plan Free
3. Cloudflare scanne et importe les enregistrements DNS de Hostinger
4. Récupération des 2 nameservers Cloudflare (genre `xxx.ns.cloudflare.com`)
5. Côté Hostinger : Domaines → klaaro.be → Custom nameservers → coller les NS Cloudflare
6. Attente propagation (15 min - 2h)

### Configuration recommandée Cloudflare

- **SSL/TLS** → mode **Full** (passer en Full strict après Let's Encrypt actif côté backend)
- **Always Use HTTPS** : ON
- **Speed → Optimization** : Auto Minify, Brotli ON
- **Security → Bot Fight Mode** : ON
- **Network → WebSockets** : ON (critique pour Supabase Realtime)

### Enregistrements DNS

| Type | Name | Content | Proxy |
|---|---|---|---|
| A | klaaro.be | `<IP Hostinger>` | 🟠 Proxied |
| CNAME | api | `<tunnel-uuid>.cfargotunnel.com` | 🟠 Proxied (ajouté auto par Cloudflare Tunnel) |

---

## 5. Étape C — VM Supabase auto-hébergée

### C.1 — Téléchargement ISO Debian 13

URL utilisée :
```
https://cdimage.debian.org/debian-cd/current/amd64/iso-cd/debian-13.4.0-amd64-netinst.iso
```

⚠️ **Piège** : `current` pointe vers la dernière stable (actuellement Debian 13). Pour forcer Debian 12 :
```
https://cdimage.debian.org/cdimage/archive/12.13.0/amd64/iso-cd/debian-12.13.0-amd64-netinst.iso
```

Téléchargé via Proxmox UI → `local (pve)` → ISO Images → Download from URL.

### C.2 — Création VM 110

| Param | Valeur |
|---|---|
| VM ID | 110 |
| Name | `supabase-klaaro` |
| Node | `pve` (master) |
| Storage | `sata-storage1T` |
| Disk | 60 GiB, SCSI VirtIO, Discard ON, SSD emulation ON |
| BIOS | OVMF (UEFI), Pre-Enroll keys OFF |
| Machine | q35 |
| CPU | 4 cores, type `host` |
| RAM | 8192 MB (sans ballooning) |
| Network | vmbr0, VirtIO, firewall ON |
| Qemu Agent | activé |
| Start at boot | ON |

### C.3 — Install Debian 13

Software selection : **uniquement** SSH server + standard system utilities (décocher tous environnements desktop).

Hostname : `supabase`
User : `gat` + mot de passe
Root : mot de passe distinct (stocké dans Bitwarden)

### C.4 — IP fixe + sudo

```bash
# Trouver le nom de l'interface
ip a   # → ens18 ou similaire

# Éditer la config réseau
nano /etc/network/interfaces
```

Bloc à mettre :
```
auto ens18
iface ens18 inet static
    address 192.168.0.110/24
    gateway 192.168.0.1
    dns-nameservers 192.168.0.200 1.1.1.1
```

Apply :
```bash
systemctl restart networking
```

Install paquets de base :
```bash
apt update
apt install -y sudo curl git ca-certificates gnupg ufw qemu-guest-agent
usermod -aG sudo gat
systemctl enable --now qemu-guest-agent
```

⚠️ **Piège** : sur Debian 13, `systemctl enable qemu-guest-agent` affiche un warning `unit files have no installation config`. **C'est normal**, le service est lancé automatiquement par udev quand le canal virtio est détecté. Vérifier avec `systemctl status qemu-guest-agent`.

⚠️ **Piège** : sur Debian, si on définit un mot de passe root à l'install, l'utilisateur normal **N'EST PAS** ajouté au groupe sudo. Il faut le faire manuellement avec `usermod -aG sudo gat` après login en root.

### C.5 — Install Docker & clone Supabase

```bash
# Docker via script officiel
curl -fsSL https://get.docker.com | sh

# Vérif
systemctl status docker
docker compose version

# Permettre à gat d'utiliser docker sans sudo
usermod -aG docker gat   # nécessite reconnexion

# Clone Supabase
cd /opt
git clone --depth 1 https://github.com/supabase/supabase
cd supabase/docker
cp .env.example .env
```

### C.6 — Génération secrets & configuration `.env`

```bash
# Secrets aléatoires
openssl rand -base64 32 | tr -d '/+=' | head -c 32   # POSTGRES_PASSWORD
openssl rand -base64 48 | tr -d '/+=' | head -c 48   # JWT_SECRET
openssl rand -base64 24 | tr -d '/+=' | head -c 24   # DASHBOARD_PASSWORD
openssl rand -base64 32 | tr -d '/+=' | head -c 32   # VAULT_ENC_KEY
openssl rand -hex 32                                  # SECRET_KEY_BASE
```

⚠️ **TOUS ces secrets dans Bitwarden, jamais en clair dans un chat ou git.**

Génération des JWT ANON_KEY et SERVICE_ROLE_KEY (signés avec JWT_SECRET) via Python :

```python
import jwt, time
JWT_SECRET = "..."  # le tien
exp = int(time.time()) + (5 * 365 * 24 * 3600)  # 5 ans

anon = jwt.encode({"role":"anon","iss":"supabase","iat":int(time.time()),"exp":exp}, JWT_SECRET, algorithm="HS256")
service = jwt.encode({"role":"service_role","iss":"supabase","iat":int(time.time()),"exp":exp}, JWT_SECRET, algorithm="HS256")

print(f"ANON_KEY={anon}")
print(f"SERVICE_ROLE_KEY={service}")
```

### Variables `.env` clés à modifier

```bash
POSTGRES_PASSWORD=<généré>
JWT_SECRET=<généré>
ANON_KEY=<JWT généré>
SERVICE_ROLE_KEY=<JWT généré>
DASHBOARD_USERNAME=gat
DASHBOARD_PASSWORD=<généré>
SECRET_KEY_BASE=<généré>
VAULT_ENC_KEY=<généré>

API_EXTERNAL_URL=https://api.klaaro.be
SUPABASE_PUBLIC_URL=https://api.klaaro.be
SITE_URL=https://klaaro.be
ADDITIONAL_REDIRECT_URLS=https://klaaro.be/auth/callback,https://app.klaaro.be/auth/callback

STUDIO_DEFAULT_ORGANIZATION=Klaaro
STUDIO_DEFAULT_PROJECT=Klaaro

# SMTP via Brevo (à configurer plus tard)
SMTP_ADMIN_EMAIL=admin@klaaro.be
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=temp
SMTP_PASS=temp
SMTP_SENDER_NAME=Klaaro

POOLER_TENANT_ID=klaaro
```

### C.6.4 — Lancement

```bash
cd /opt/supabase/docker
docker compose pull   # ~2 Go, ~5 min
docker compose up -d
docker compose ps     # vérifier que tout est healthy après 1-2 min
```

### Conteneurs attendus (12 au total)

- `supabase-db` (Postgres 15) — DB principale
- `supabase-kong` (port 8000) — API gateway, **seul exposé**
- `supabase-auth` — GoTrue (auth)
- `supabase-rest` — PostgREST (API REST auto-générée)
- `supabase-realtime` — WebSocket subscriptions
- `supabase-storage` — Storage S3-like
- `supabase-studio` — UI admin web
- `supabase-meta` — Postgres metadata API
- `supabase-edge-functions` — Deno runtime
- `supabase-analytics` — Logflare
- `supabase-vector` — Log shipping
- `supabase-imgproxy` — Transformation d'images
- `supabase-pooler` — Supavisor (pool de connexions, ports 5432/6543)

### Tests

```bash
# Local
curl http://localhost:8000/rest/v1/ -H "apikey: ANON_KEY"
# → JSON OpenAPI

# Studio (via Kong avec basic auth)
http://192.168.0.110:8000   # depuis ton PC
# Login : gat / DASHBOARD_PASSWORD
```

⚠️ **Piège port 3000** : Studio écoute sur 3000 mais **uniquement à l'intérieur du réseau Docker**. Il n'est pas mappé sur l'host. L'accès se fait via Kong (8000), qui route en interne vers Studio. Ne **jamais exposer 3000 publiquement**.

### Snapshot ZFS de sécurité

Sidebar Proxmox → VM 110 → Snapshots → Take Snapshot
- Name : `supabase-fresh-install`
- Include RAM : OFF

---

## 6. Étape D — Cloudflare Tunnel (à faire)

### Pourquoi un tunnel plutôt que du port forwarding

- ✅ Aucun port ouvert sur la Livebox
- ✅ Marche même en CGNAT (Orange BE peut en mettre un jour)
- ✅ IP publique masquée
- ✅ DDoS protection Cloudflare native
- ✅ SSL automatique

### D.1 — Créer le tunnel côté Cloudflare

1. https://one.dash.cloudflare.com/ → Networks → Tunnels → Create a tunnel
2. Type : Cloudflared
3. Tunnel name : `klaaro-lab`
4. Récupérer la commande d'install Debian (avec token)

### D.2 — Créer LXC 111 dans Proxmox

| Param | Valeur |
|---|---|
| CT ID | 111 |
| Hostname | `cloudflared` |
| Unprivileged | ON |
| Template | `debian-13-standard` (à télécharger via local → CT Templates) |
| Storage | `sata-storage1T` |
| Disk | 2 GiB |
| RAM | 256 MiB |
| Swap | 256 MiB |
| Cores | 1 |
| IPv4 | Static `192.168.0.111/24` |
| Gateway | `192.168.0.1` |
| Start at boot | ON |

### D.3 — Installer cloudflared

```bash
apt update && apt upgrade -y
apt install -y curl

# La commande exacte vient de Cloudflare en D.1
curl -L --output cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
dpkg -i cloudflared.deb
cloudflared service install <TOKEN_FOURNI_PAR_CLOUDFLARE>

systemctl status cloudflared   # active (running)
```

### D.4 — Configurer la route publique

Côté Cloudflare Zero Trust → Tunnel `klaaro-lab` → Public Hostname :
- Subdomain : `api`
- Domain : `klaaro.be`
- Service : `HTTP`
- URL : `192.168.0.110:8000`
- Save

Cloudflare crée automatiquement un CNAME `api.klaaro.be → <uuid>.cfargotunnel.com` dans le DNS.

### D.5 — Test bout-en-bout

```bash
curl https://api.klaaro.be/rest/v1/ -H "apikey: ANON_KEY"
# Doit retourner le même JSON OpenAPI qu'en local
```

---

## 7. Étape E — Migration data & Klaaro app (à faire)

### E.1 — Export depuis l'ancienne Supabase cloud

```bash
# Récupérer la connection string du projet cloud (Settings → Database)
PGPASSWORD=<old_password> pg_dump \
  -h db.<old-project-ref>.supabase.co \
  -U postgres -d postgres \
  --no-owner --no-acl \
  -f klaaro-cloud-export.sql
```

⚠️ Tester d'abord sur une copie : créer un projet Supabase test, dump → restore → vérifier que tout passe avant de toucher à la prod.

### E.2 — Import dans la Supabase locale

```bash
# Copier le dump dans le conteneur supabase-db
docker cp klaaro-cloud-export.sql supabase-db:/tmp/

# Restore
docker exec -it supabase-db psql -U postgres -d postgres -f /tmp/klaaro-cloud-export.sql
```

### E.3 — Mettre à jour le code Klaaro

Variables d'environnement à changer dans le code de l'app :

```
SUPABASE_URL=https://api.klaaro.be
SUPABASE_ANON_KEY=<la nouvelle ANON_KEY>
SUPABASE_SERVICE_ROLE_KEY=<la nouvelle SERVICE_ROLE_KEY>
```

### E.4 — Tests fonctionnels

- Auth : login/signup utilisateur fonctionne
- Photo facture : upload Storage OK
- IA OCR → extraction JSON → UBL XML
- Validation TVA belge
- (Plus tard) Envoi Peppol via Storecove

---

## 8. Étape F — Backup Borg vers Hetzner (à faire)

### F.1 — Commander BX11

https://www.hetzner.com/storage/storage-box/ → BX11 (3,81€/mois, 1 To)
Activer SSH dans Sub-accounts → Settings.

### F.2 — Setup Borg sur la VM Supabase

```bash
apt install -y borgbackup
ssh-keygen -t ed25519 -f ~/.ssh/hetzner_borg -N ""
cat ~/.ssh/hetzner_borg.pub
# → coller la clé publique dans Hetzner Storage Box (SSH keys)

# Init repo (UNE FOIS)
export BORG_PASSPHRASE="UNE_PHRASE_LONGUE_UNIQUE"
export BORG_REPO="ssh://uXXXXXX@uXXXXXX.your-storagebox.de:23/./klaaro-backup"
borg init --encryption=repokey-blake2 --rsh "ssh -i ~/.ssh/hetzner_borg" $BORG_REPO
```

⚠️ **Note la passphrase dans Bitwarden — sans elle = données perdues à jamais.**

### F.3 — Script de backup quotidien

Voir le fichier `backup-supabase.sh` fourni précédemment. Cron à 3h du matin :
```
0 3 * * * /root/backup-supabase.sh >> /var/log/klaaro-backup.log 2>&1
```

Rétention : 7 quotidiens, 4 hebdo, 6 mensuels.

### F.4 — Test de restore (mensuel obligatoire)

```bash
borg list ::
borg extract ::klaaro-2026-05-XX_03-00
# → vérifier que le SQL dump est lisible
# Un backup non testé n'est pas un backup.
```

---

## 9. Pièges rencontrés & solutions

| Symptôme | Cause | Solution |
|---|---|---|
| `apt update` → 401 sur enterprise.proxmox.com | Repos enterprise actifs sans licence | Vider les fichiers `pve-enterprise.list` et `ceph-squid.list` |
| `Malformed entry... (Component)` | Ligne `deb` mal formée (3 parties au lieu de 4) | Format : `deb URL trixie pve-no-subscription` |
| 2 nœuds avec hostname `pve` | Hostname par défaut à l'install | `hostnamectl set-hostname` + edit `/etc/hosts` + reboot |
| `cluster join` demande mauvais password | Confusion master vs nœud local | Toujours mdp **root du master** lors du Join |
| 404 sur ISO Debian 12.11 | `current` a basculé vers 13 | Utiliser `13.4.0` ou archive 12.13 |
| `qemu-guest-agent` warning enable | Service auto-démarré par udev sur D13 | Ignorer le warning, vérifier avec `status` |
| `sudo: command not found` | Pas dans le groupe sudo (mdp root défini) | `usermod -aG sudo gat` en root |
| Studio inaccessible sur :3000 | Pas mappé sur l'host par Supabase OSS | Accéder via Kong sur :8000 |
| `realtime` reste unhealthy | Init lente ou config | À investiguer au prochain login (logs : `docker compose logs realtime`) |
| Curl Kong sans apikey → "No API key found" | C'est le comportement attendu | Toujours passer `-H "apikey: ANON_KEY"` |

---

## 10. Commandes utiles au quotidien

### Cluster Proxmox

```bash
pvecm status                      # état du cluster
pvecm nodes                       # liste des nœuds
qm list                           # VMs sur le nœud courant
pct list                          # LXCs sur le nœud courant
qm migrate 110 pve-node2 --online # migrer VM 110 vers node2 en live
```

### Supabase

```bash
cd /opt/supabase/docker

docker compose ps                 # état des conteneurs
docker compose logs -f kong       # logs en live d'un service
docker compose restart auth       # restart d'un service
docker compose down               # arrêt complet
docker compose up -d              # redémarrage

# Snapshot Postgres ad hoc
docker exec supabase-db pg_dumpall -U postgres > /tmp/dump-$(date +%F).sql
```

### Maintenance VM

```bash
# Snapshot ZFS via UI Proxmox ou CLI
qm snapshot 110 before-update --description "Avant maj Supabase"
qm rollback 110 before-update     # rollback
qm delsnapshot 110 before-update  # supprimer snapshot
```

### Cloudflare Tunnel (LXC 111)

```bash
systemctl status cloudflared
systemctl restart cloudflared
journalctl -u cloudflared -f      # logs en live
```

---

## 11. Roadmap Klaaro produit

### Priorité 1 — Lancer Klaaro v1 Belgique (cette semaine)

- [ ] Migrer data depuis Supabase cloud → local (étape E)
- [ ] Update code Klaaro avec api.klaaro.be (étape E.3)
- [ ] Compte Storecove sandbox → intégration envoi Peppol
- [ ] Refaire les visuels landing (vrais screenshots, pas Imagen avec texte cassé)
- ✅ Ajouter Mentions Légales / CGU / Privacy (Standard Belge)
- [ ] Supprimer faux témoignages "Marc/Sophie/Dr Lemaire" du Play Store
- [ ] Brevo SMTP pour les emails d'auth
- [ ] 5 posts LinkedIn éducation Peppol (sans pitch produit)
- [ ] 3 groupes FB indés belges + r/belgium
- [ ] DM 20 comptables LinkedIn pour partenariat

**Objectif 30 jours** : 5 utilisateurs payants à 9,99€/mois.

### Priorité 2 — Préparer la France (6-12 mois)

- [ ] Sept 2026 : ouvrir l'inscription FR pour la **réception** Peppol
- [ ] Sept 2026 : démarrer conversations avec 2-3 PA agréées (Pennylane, Sage, etc.)
- [ ] Mi-2027 : intégration partenariat PA pour l'**émission** TPE/PME
- [ ] Sept 2027 : lancement effectif Klaaro France émission

### Priorité 3 — Infrastructure & resilience (en parallèle)

- [ ] Backup Borg vers Hetzner BX11 (étape F)
- [ ] Test restore mensuel
- [ ] Fix `realtime` unhealthy
- [ ] Ajouter "VZDump backup file" au content de sata-storage1T
- [ ] Réservation DHCP pour les IPs fixes dans AdGuard
- [ ] Migrer Hostinger → Vercel pour la landing klaaro.be statique
- [ ] Cloudflare SSL en mode Full Strict (après Let's Encrypt côté backend)

### Priorité 4 — Outils dev (à voir après MVP)

- [ ] Cline + OpenRouter dans VS Code (assistant code multi-modèle)
- [ ] Coolify ou Dokploy sur node3 pour CI/CD
- [ ] Évaluation Paperclip pour orchestration agents Klaaro (post-launch)
- [ ] OpenClaw : décision garder ou archiver après stabilisation Klaaro

### Idées parquées (à reprendre quand Klaaro génère du revenu)

- Suno prompt optimizer en micro-SaaS (€4.99/mois)
- "Site + agent IA" pack pour PME locales (€2500 + €99/mois)
- Formation Copilot pour écoles & PME
- YourMuz (creator monetization)
- Callfex DAO (call center crypto)
- App de clips automatisés multiplateforme

---

## Contacts d'urgence

- **Cloudflare support** : ticket via dashboard
- **Hetzner support** : robot.hetzner.com
- **Storecove support** : support@storecove.com
- **Communauté Proxmox** : forum.proxmox.com (très actif)
- **Communauté Supabase self-host** : github.com/supabase/supabase/discussions

---

**Fin du runbook v1.** Mis à jour à chaque étape franchie.
