"""Ferramentas de manutenção do catálogo (usadas pelo Claude no chat).

Estrutura do site:
  index.html             código do site (sem dados)
  dados/catalogo.json    {"games": [...], "wishlist": [...], "voted": [...], "config": {"voteBudget": 8, "nightPoints": 8}}
  img/<id>-<hash>.jpg    fotos comprimidas (o hash muda quando a foto muda, evitando cache velho)

Uso típico:
  import sys; sys.path.insert(0, "ferramentas")
  from catalogo import *
  cat = carregar()
  cat["games"].append({... "thumb": salvar_imagem("foto.jpg", "novo-jogo") ...})
  salvar(cat)          # grava o JSON e apaga imagens que ninguém mais usa
"""
import base64, hashlib, io, json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JSON_PATH = os.path.join(RAIZ, "dados", "catalogo.json")
IMG_DIR = os.path.join(RAIZ, "img")


def carregar():
    with open(JSON_PATH, encoding="utf-8") as f:
        return json.load(f)


def _gravar_jpeg(dados: bytes, id_: str) -> str:
    os.makedirs(IMG_DIR, exist_ok=True)
    h = hashlib.sha256(dados).hexdigest()[:8]
    nome = f"{id_}-{h}.jpg"
    with open(os.path.join(IMG_DIR, nome), "wb") as f:
        f.write(dados)
    return "img/" + nome


def comprimir(path, max_px=450, q=80) -> bytes:
    """Compressão obrigatória de toda foto: máx. 450x450, JPEG q80 (~14–50 KB)."""
    from PIL import Image, ImageOps
    im = Image.open(path)
    try:
        im = ImageOps.exif_transpose(im)
    except Exception:
        pass
    im = im.convert("RGB")
    im.thumbnail((max_px, max_px))
    for qual in (q, 75, 70, 65):
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=qual, optimize=True)
        if buf.tell() <= 80 * 1024:
            break
    return buf.getvalue()


def salvar_imagem(path, id_) -> str:
    """Comprime a foto em `path` e devolve o caminho relativo (img/...) para usar em thumb."""
    dados = comprimir(path)
    rel = _gravar_jpeg(dados, id_)
    print(f"{rel}: {len(dados)/1024:.1f} KB")
    return rel


def dataurl_para_imagem(dataurl, id_) -> str:
    """Converte um data:image/jpeg;base64 (já comprimido) em arquivo."""
    m = re.match(r"data:image/[a-z]+;base64,(.*)$", dataurl, re.S)
    return _gravar_jpeg(base64.b64decode(m.group(1)), id_)


def imagens_usadas(cat):
    usadas = set()
    for item in cat["games"] + cat["wishlist"]:
        for k in ("thumb", "expansionThumb"):
            v = item.get(k) or ""
            if v.startswith("img/"):
                usadas.add(v[4:])
    return usadas


def validar(cat):
    ids = [g["id"] for g in cat["games"]]
    assert len(ids) == len(set(ids)), "ids de jogos repetidos"
    wids = [w["id"] for w in cat["wishlist"]]
    assert len(wids) == len(set(wids)), "ids de desejos repetidos"
    for g in cat["games"]:
        assert isinstance(g.get("weight"), (int, float)) and g["weight"] >= 1, f"peso inválido: {g['id']}"
        assert isinstance(g.get("bombonus"), str), f"bombonus inválido: {g['id']}"
    assert all(v in ids for v in cat["voted"]), "VOTED com id inexistente"
    assert len(cat["voted"]) == len(set(cat["voted"])), "VOTED repetido"
    cfg = cat.get("config", {})
    for k in ("voteBudget", "nightPoints"):
        assert k not in cfg or (isinstance(cfg[k], int) and cfg[k] >= 1), f"config.{k} inválido"
    for sa in cat.get("secretAudios", []):
        assert isinstance(sa.get("letra"), int) and 1 <= sa["letra"] <= 14, f"secretAudios: letra inválida {sa}"
        assert isinstance(sa.get("tema"), str) and sa.get("modo") in (None, "claro", "escuro"), f"secretAudios: tema/modo inválido {sa}"
        arq = sa.get("arquivo") or ""
        assert arq.startswith("sons/") and os.path.exists(os.path.join(RAIZ, arq)), f"secretAudios: arquivo faltando {arq}"
    ids_jogos = {g["id"] for g in cat["games"]}
    nomes_isaac = set()
    for c in cat.get("isaacCharacters") or []:
        assert isinstance(c.get("nome"), str) and c["nome"].strip(), f"isaacCharacters: nome vazio em {c}"
        assert c["nome"] not in nomes_isaac, f"isaacCharacters: repetido {c['nome']}"
        nomes_isaac.add(c["nome"])
        if "versoes" in c:
            assert isinstance(c["versoes"], list) and c["versoes"] and all(isinstance(v, str) and v.strip() for v in c["versoes"]), f"isaacCharacters: versoes inválidas em {c['nome']}"
    for k, r in (cat.get("ratings") or {}).items():
        assert k in ids_jogos, f"ratings: jogo desconhecido {k}"
        assert isinstance(r.get("count"), int) and r["count"] >= 1 and 1 <= float(r.get("avg", 0)) <= 10, f"ratings inválido em {k}"
    res = cat.get("votedResult")
    if res is not None:
        assert isinstance(res.get("ranking"), list), "votedResult.ranking inválido"
        for r in res["ranking"]:
            assert isinstance(r.get("id"), str) and isinstance(r.get("votes"), int), "votedResult: linha inválida"
    for item in cat["games"] + cat["wishlist"]:
        for k in ("thumb", "expansionThumb"):
            v = item.get(k) or ""
            assert not v.startswith("data:"), f"imagem embutida em {item['id']}.{k}"
            if v:
                assert os.path.exists(os.path.join(RAIZ, v)), f"imagem faltando: {v}"


def salvar(cat):
    validar(cat)
    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(cat, f, ensure_ascii=False, indent=2)
        f.write("\n")
    usadas = imagens_usadas(cat)
    for nome in os.listdir(IMG_DIR):
        if nome.endswith(".jpg") and nome not in usadas:
            os.remove(os.path.join(IMG_DIR, nome))
            print("imagem sem uso removida:", nome)
    print(f"ok: {len(cat['games'])} jogos, {len(cat['wishlist'])} desejos, {len(cat['voted'])} votados")
