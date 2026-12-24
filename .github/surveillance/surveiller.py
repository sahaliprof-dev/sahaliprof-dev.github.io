"""Vérifie que chaque site répond. Ouvre une alerte (issue) en cas de panne, la ferme au retour.
   Avec « liens » en argument : contrôle aussi les liens de chaque page."""
import json, os, re, sys, time, html, urllib.request, urllib.error
from datetime import datetime
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo
API = os.environ.get("GITHUB_API_URL", "https://api.github.com")
REPO, TOKEN = os.environ.get("GITHUB_REPOSITORY", ""), os.environ.get("GITHUB_TOKEN", "")
PAUSE = int(os.environ.get("PAUSE", "45"))
UA = {"User-Agent": "Mozilla/5.0 (surveillance Atelier Calibre)"}

def lire(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
        return r.status, r.read(3_000_000).decode("utf-8", "replace")

def panne(url, texte):
    """None si tout va bien, sinon la raison. Trois essais avant de conclure."""
    raison = None
    for i in range(3):
        if i: time.sleep(PAUSE)
        try:
            _, corps = lire(url)
            if not texte or texte.lower() in html.unescape(corps).lower(): return None
            raison = f"la page répond, mais le texte « {texte} » n'y est plus"
        except urllib.error.HTTPError as e: raison = f"erreur {e.code}"
        except Exception as e: raison = f"pas de réponse ({type(e).__name__})"
    return raison

def api(methode, chemin, corps=None):
    q = urllib.request.Request(f"{API}/repos/{REPO}/{chemin}", method=methode, data=json.dumps(corps).encode() if corps else None,
        headers={"Authorization": f"Bearer {TOKEN}", "Accept": "application/vnd.github+json", **UA})
    with urllib.request.urlopen(q, timeout=25) as r: return json.loads(r.read() or "null")

def liens_casses(url):
    _, corps = lire(url); mauvais = []
    for l in sorted({urljoin(url, html.unescape(x)).split("#")[0] for x in re.findall(r'<a\b[^>]*\bhref="([^"]+)"', corps)}):
        if not l.startswith("http"): continue
        try: lire(l)
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): mauvais.append(f"{l} (erreur {e.code})")
        except Exception as e: mauvais.append(f"{l} ({type(e).__name__})")
    return mauvais

def main():
    quand = datetime.now(ZoneInfo("Europe/Paris")).strftime("%d/%m/%Y à %H:%M")
    sites = []
    for l in (Path(__file__).parent / "sites.txt").read_text("utf-8").splitlines():
        if l.strip() and not l.startswith("#"):
            u, _, t = l.partition(" | "); sites.append((u.strip(), t.strip()))
    etats = {f"Site en panne : {u}": panne(u, t) for u, t in sites}
    if "liens" in sys.argv:
        for u, _ in sites:
            if not etats[f"Site en panne : {u}"]:
                m = liens_casses(u); etats[f"Liens cassés : {u}"] = "\n".join("- " + x for x in m) or None
    for k, v in etats.items(): print("PANNE" if v else "OK   ", k, "" if not v else "→ " + v)
    ouvertes = {i["title"]: i["number"] for i in api("GET", "issues?state=open&creator=github-actions[bot]&per_page=100") if "pull_request" not in i}
    for titre, raison in etats.items():
        if raison and titre not in ouvertes:
            api("POST", "issues", {"title": titre, "assignees": [REPO.split("/")[0]], "body": f"Constaté le {quand} (heure de Paris), après trois essais.\n\n{raison}\n\nCette alerte se ferme toute seule quand le problème est réglé."})
    for titre, n in ouvertes.items():
        # une adresse retirée de la liste ferme aussi son alerte ; les liens ne sont jugés que lors du contrôle des liens
        if titre.startswith("Site en panne : ") and not etats.get(titre) or titre in etats and not etats[titre]:
            api("POST", f"issues/{n}/comments", {"body": f"Réglé : constaté le {quand} (heure de Paris)."})
            api("PATCH", f"issues/{n}", {"state": "closed"})
main()
