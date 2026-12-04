# Prueba de extremo a extremo del modo Supabase SIN Supabase: intercepta /auth/v1 y /rest/v1
# con un backend en memoria. Requiere Python + Playwright y Chrome.
# Uso:  NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54400 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=test pnpm dev -p 3101
#       python3 tests/e2e/remote.py http://localhost:3101
import base64, json, sys, time, uuid
from datetime import datetime, timezone
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

APP = sys.argv[1]
TABLES = ["workspaces","workspace_members","workspace_invites","divisions","training_docs","clients","leads","crm_templates","projects","tasks","messages",
          "prospect_verticals","prospects","prospect_events","prospect_segments","lead_activities"]
DB = {t: [] for t in TABLES}
USERS = {}
LOG = []          # (operación, tabla, nº filas)
FAIL = {"table": None}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*"}
now = lambda: datetime.now(timezone.utc).isoformat()
b64 = lambda d: base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")

def session(u):
    exp = int(time.time()) + 3600
    tok = f'{b64({"alg":"HS256","typ":"JWT"})}.{b64({"sub":u["id"],"role":"authenticated","email":u["email"],"exp":exp,"aud":"authenticated"})}.sig'
    user = {"id": u["id"], "aud": "authenticated", "role": "authenticated", "email": u["email"], "email_confirmed_at": now(),
            "user_metadata": u["meta"], "app_metadata": {"provider": "email"}, "created_at": now()}
    return {"access_token": tok, "token_type": "bearer", "expires_in": 3600, "expires_at": exp, "refresh_token": "r-" + u["id"], "user": user}

def uid_of(req):
    tok = (req.headers.get("authorization") or "").replace("Bearer ", "")
    try:
        p = tok.split(".")[1]; return json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)))["sub"]
    except Exception:
        return None

def match(row, q):
    for k, vals in q.items():
        if k in ("select", "order", "limit", "offset", "columns", "on_conflict", "or"): continue
        cur = row.get(k); txt = str(cur).lower() if isinstance(cur, bool) else str(cur)
        for v in vals:
            if v.startswith("eq.") and txt != v[3:]: return False
            if v.startswith("neq.") and ("" if cur is None else txt) == v[4:]: return False
            if v.startswith("in.(") and txt not in v[4:-1].replace('"', "").split(","): return False
            if v.startswith("not.in.(") and txt in v[8:-1].split(","): return False
            if v == "is.null" and cur is not None: return False
            if v.startswith("gte.") and not (cur or 0) >= float(v[4:]): return False
            if v.startswith("gt.") and not (cur or 0) > float(v[3:]): return False
            if v.startswith("ilike.") and v[6:].strip("%*").lower() not in txt.lower(): return False
    return True

def handle(route):
    req = route.request; u = urlparse(req.url); path = u.path; q = parse_qs(u.query)
    def out(status=200, body=None):
        route.fulfill(status=status, headers={**CORS, "content-type": "application/json"}, body="" if body is None else json.dumps(body))
    if req.method == "OPTIONS": return out(204)
    body = None
    if req.post_data:
        try: body = json.loads(req.post_data)
        except Exception: body = None
    if path == "/auth/v1/signup":
        if body["email"] in USERS: return out(422, {"msg": "User already registered"})
        usr = {"id": str(uuid.uuid4()), "email": body["email"], "password": body["password"], "meta": body.get("data") or {}}
        USERS[usr["email"]] = usr; return out(200, session(usr))
    if path == "/auth/v1/token":
        usr = USERS.get((body or {}).get("email"))
        if q.get("grant_type") == ["password"] and usr and usr["password"] == body.get("password"): return out(200, session(usr))
        return out(400, {"error": "invalid_grant", "error_description": "Invalid login credentials", "msg": "Invalid login credentials"})
    if path.startswith("/auth/v1/"): return out(204)
    me = uid_of(req); user = next((x for x in USERS.values() if x["id"] == me), None)
    if path == "/rest/v1/rpc/accept_invites":
        n = 0
        for inv in [i for i in DB["workspace_invites"] if user and i["email"].lower() == user["email"].lower()]:
            name = user["meta"].get("full_name") or user["email"].split("@")[0]
            DB["workspace_members"].append({"id": str(uuid.uuid4()), "workspace_id": inv["workspace_id"], "user_id": me, "full_name": name, "email": user["email"],
                                            "role": inv["role"], "avatar_initials": "".join(w[0] for w in name.split()[:2]).upper(), "role_label": "", "avatar_bg": "#EFEAE2", "created_at": now()})
            DB["workspace_invites"].remove(inv); n += 1
        return out(200, n)
    if path == "/rest/v1/rpc/create_workspace":
        ws = str(uuid.uuid4()); DB["workspaces"].append({"id": ws, "name": body["p_name"], "slug": "x", "created_at": now()})
        DB["workspace_members"].append({"id": str(uuid.uuid4()), "workspace_id": ws, "user_id": me, "full_name": body["p_full_name"], "email": user["email"], "role": "admin",
                                        "avatar_initials": "".join(w[0] for w in body["p_full_name"].split()[:2]).upper(), "role_label": "Dirección", "avatar_bg": "#EFEAE2", "created_at": now()})
        return out(200, ws)
    if path == "/rest/v1/rpc/import_prospects":
        new = upd = 0
        for r in body["p_rows"]:
            old = next((x for x in DB["prospects"] if x["dedupe_key"] == r["dedupe_key"]), None)
            if old: old.update({k: v for k, v in r.items() if k != "status"}); upd += 1
            else:
                soft = ((r.get("tech_signals") or {}).get("realEstateSoftware") or [""])[0]
                DB["prospects"].append({"id": str(uuid.uuid4()), "vertical_id": body["p_vertical"], "attempts": 0, "assigned_to": None, "next_action_at": None,
                                        "software": soft, "franchise": "", "has_mobile": (r.get("phone") or "").replace(" ", "")[-9:][:1] in ("6", "7"), **r}); new += 1
        LOG.append(("rpc", "import_prospects", len(body["p_rows"]))); return out(200, {"nuevas": new, "actualizadas": upd})
    if path == "/rest/v1/rpc/prospect_stats":
        groups = {}
        for e in DB["prospect_events"]:
            if e.get("kind") == "call" and e.get("outcome") and not e.get("undone_at"):
                key = (e["member_id"], e["member_name"], e["outcome"]); groups[key] = groups.get(key, 0) + 1
        return out(200, [{"member_id": m, "member_name": name, "outcome": o, "total": t} for (m, name, o), t in groups.items()])
    if path.startswith("/rest/v1/"):
        table = path.split("/")[3]
        if req.method == "GET":
            rows = [r for r in DB[table] if match(r, q)]
            if "order" in q:
                col, _, direction = q["order"][0].partition(".")
                rows.sort(key=lambda r: str(r.get(col) or ""), reverse=direction.startswith("desc"))
            total = len(rows)
            if "offset" in q: rows = rows[int(q["offset"][0]):]
            if "limit" in q: rows = rows[: int(q["limit"][0])]
            if "vnd.pgrst.object" in (req.headers.get("accept") or ""): return out(200, rows[0]) if rows else out(406, {"message": "no rows"})
            if "count=exact" in (req.headers.get("prefer") or ""):
                span = f"0-{len(rows) - 1}" if rows else "*"
                return route.fulfill(status=200, headers={**CORS, "content-type": "application/json", "content-range": f"{span}/{total}"}, body=json.dumps(rows))
            return out(200, rows)
        if table == FAIL["table"]: return out(400, {"message": "fallo simulado"})
        if req.method == "POST":
            rows = body if isinstance(body, list) else [body]
            upsert = "merge-duplicates" in (req.headers.get("prefer") or "")
            for r in rows:
                r.setdefault("id", str(uuid.uuid4()))
                old = next((x for x in DB[table] if x["id"] == r["id"]), None)
                if old and not upsert: return out(409, {"message": "duplicate key"})
                if old: old.update(r)
                else: DB[table].append({"created_at": now(), **r})
            LOG.append(("upsert" if upsert else "insert", table, len(rows)))
            if "return=representation" in (req.headers.get("prefer") or ""):
                return out(201, rows[0] if "vnd.pgrst.object" in (req.headers.get("accept") or "") else rows)
            return out(201)
        if req.method == "PATCH":
            hit = [r for r in DB[table] if match(r, q)]
            for r in hit: r.update(body)
            LOG.append(("patch", table, len(hit))); return out(204)
        if req.method == "DELETE":
            before = len(DB[table]); DB[table][:] = [r for r in DB[table] if not match(r, q)]
            LOG.append(("delete", table, before - len(DB[table]))); return out(204)
    out(404, {"message": "ruta no simulada: " + path})

def ok(label, cond, extra=""):
    print(("ok   " if cond else "FALLO ") + label + (f"  → {extra}" if extra and not cond else ""))
    if not cond: RESULT["fail"] += 1
RESULT = {"fail": 0}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    def new_ctx():
        c = b.new_context(viewport={"width": 1440, "height": 900}, locale="es-ES")
        c.route("**/auth/v1/**", handle); c.route("**/rest/v1/**", handle)
        pg = c.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        return c, pg, errs
    ctx, pg, errs = new_ctx()
    side = lambda page: page.locator("aside nav")
    def shut():
        # Una ficha abierta en la ventana lateral tapa lo que tiene detrás: se cierra antes de seguir.
        # Con el cursor en un campo, el primer Esc solo sale del campo; el siguiente cierra la ventana.
        for _ in range(3):
            if not pg.locator('[role="dialog"][aria-modal="true"]').count(): break
            pg.keyboard.press("Escape"); pg.wait_for_timeout(350)
    def nav(name, nth=0):
        shut()
        side(pg).get_by_text(name, exact=True).nth(nth).click(); pg.wait_for_timeout(300)

    pg.goto(APP, wait_until="networkidle")
    expect(pg.get_by_role("heading", name="Bienvenido de nuevo")).to_be_visible(timeout=20000)
    pg.get_by_role("button", name="Crear cuenta").first.click()
    pg.get_by_label("Nombre y apellidos").fill("Ana Admin")
    pg.get_by_label("Correo").fill("ana@error404.test")
    pg.locator('form input[type="password"]').fill("secreto-123")
    pg.locator("form button[type=submit]").click()
    expect(pg.get_by_role("heading", name="Crea el espacio de tu empresa")).to_be_visible()
    ok("el nombre viene del registro", pg.get_by_label("Tu nombre").input_value() == "Ana Admin")
    pg.get_by_label("Nombre de la empresa").fill("Error 404 Studio")
    pg.locator("form button[type=submit]").click()
    expect(pg.locator("aside").first.get_by_text("Ana Admin")).to_be_visible()
    pg.wait_for_timeout(1200)
    ok("entra al CRM con su espacio", pg.locator("aside").first.get_by_text("Error 404 Studio").count() == 1)
    ok("solo se crean las divisiones; no sube datos de ejemplo", LOG == [("insert", "divisions", 3)], str(LOG))
    ok("empieza vacío", all(len(DB[t]) == 0 for t in ["leads", "clients", "projects", "tasks", "messages", "training_docs"]))
    for v in ["Prospección", "Empresas", "Oportunidades", "Proyectos", "Formación", "Chat", "Catálogo", "Equipo", "Hoy"]: nav(v)
    ok("todas las vistas aguantan sin datos", errs == [], str(errs[:3]))
    pg.screenshot(path="/tmp/crm-e2e.png")
    member = DB["workspace_members"][0]["id"]
    inmo = next(d["id"] for d in DB["divisions"] if d["name"] == "Inmobiliaria")

    nav("Oportunidades")
    pg.keyboard.press("c")
    pg.get_by_label("Empresa").fill("Clínica Sol"); pg.get_by_label("Qué necesita").fill("CRM de pacientes")
    pg.get_by_role("button", name="Crear oportunidad").click(); pg.wait_for_timeout(700)
    lead = DB["leads"][0] if DB["leads"] else {}
    ok("alta rápida guardada", len(DB["leads"]) == 1 and LOG[-1] == ("insert", "leads", 1), str(LOG))
    ok("queda en la división en la que se estaba", lead.get("division_id") == inmo, str(lead.get("division_id")))
    ok("responsable = quien la crea, con id real", lead.get("owner_id") == member, str(lead.get("owner_id")))
    ok("fecha de alta en ISO", str(lead.get("created_at", "")).endswith("Z"), str(lead.get("created_at")))

    pg.get_by_text("Clínica Sol").first.click(); pg.wait_for_timeout(300)
    pg.get_by_role("complementary", name="Propiedades").get_by_role("button", name="Etapa").click(); pg.get_by_role("option", name="Contactado").click(); pg.wait_for_timeout(700)
    ok("cambio de etapa: una sola escritura", LOG[-1] == ("upsert", "leads", 1) and lead.get("stage") == "contactado", str(LOG[-2:]))
    pg.get_by_role("group", name="Tipo de actividad").get_by_role("button", name="Reunión").click()
    pg.get_by_label("Resumen de actividad").fill("Demo con la doctora, piden presupuesto"); pg.get_by_role("button", name="Registrar").click(); pg.wait_for_timeout(700)
    act = DB["lead_activities"][0] if DB["lead_activities"] else {}
    ok("la actividad de la oportunidad se guarda en la base, firmada por quien la apunta",
       act.get("lead_id") == lead.get("id") and act.get("member_id") == member and act.get("kind") == "reunion" and act.get("summary") == "Demo con la doctora, piden presupuesto"
       and pg.get_by_text("Demo con la doctora, piden presupuesto").count() == 1, str(act))

    n = len(LOG)
    pg.get_by_role("button", name="Convertir en cliente y proyecto").click(); pg.wait_for_timeout(900)
    ok("conversión: cliente → proyecto → tarea, y lead ganado",
       [x[:2] for x in LOG[n:]] == [("insert", "clients"), ("upsert", "leads"), ("insert", "projects"), ("insert", "tasks")]
       and lead.get("stage") == "ganado" and DB["projects"][0]["client_id"] == DB["clients"][0]["id"]
       and DB["projects"][0]["division_id"] == inmo and DB["clients"][0]["division_id"] == inmo
       and DB["projects"][0]["owner_id"] == member and DB["tasks"][0]["assignee_id"] == member, str(LOG[n:]))
    ok("la oportunidad ganada queda enlazada con su empresa por identificador", lead.get("client_id") == DB["clients"][0]["id"], str(lead.get("client_id")))

    nav("Proyectos"); pg.get_by_text("CRM de pacientes").first.click(); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Chat del equipo").click(); pg.wait_for_timeout(200)
    box = pg.get_by_label("Mensaje", exact=True)
    box.fill("Primer mensaje real"); pg.get_by_role("button", name="Enviar", exact=True).click(); pg.wait_for_timeout(700)
    msg = DB["messages"][0] if DB["messages"] else {}
    ok("mensaje guardado con autor real", msg.get("sender_id") == member and msg.get("content") == "Primer mensaje real", str(LOG[-1]))
    ok("el chat separa los mensajes por día", pg.get_by_text("Hoy", exact=True).count() >= 1)

    # Chat de equipo: nombrar con @, reaccionar, fijar y dar una orden.
    box.press_sequentially("Oye @an"); pg.wait_for_timeout(200); pg.keyboard.press("Enter")
    box.press_sequentially("mira esto"); pg.keyboard.press("Enter"); pg.wait_for_timeout(700)
    named = DB["messages"][1] if len(DB["messages"]) > 1 else {}
    ok("nombrar a alguien guarda su ficha en el mensaje", named.get("content") == f"Oye @[Ana Admin](m:{member}) mira esto", str(named.get("content")))
    first = pg.locator(f"#msg-{msg.get('id')}")
    first.hover(); first.get_by_role("button", name="Reaccionar", exact=True).click()
    first.get_by_role("button", name="Reaccionar con 👍").click(); pg.wait_for_timeout(700)
    ok("reacción guardada", DB["messages"][0].get("reactions") == {"👍": [member]}, str(DB["messages"][0].get("reactions")))
    first.hover(); first.get_by_role("button", name="Más acciones").click()
    pg.get_by_role("menuitem", name="Fijar").click(); pg.wait_for_timeout(700)
    ok("mensaje fijado", DB["messages"][0].get("pinned") is True and pg.get_by_role("button", name="Fijado").count() == 1)
    # Un acceso directo abre la ficha al lado: no se sale del chat ni cambia la dirección.
    here = pg.evaluate("location.hash")
    pg.get_by_role("group", name="Accesos directos").get_by_role("button").first.click(); pg.wait_for_timeout(300)
    ok("un acceso directo abre la ficha sin salir del chat",
       pg.get_by_role("dialog", name="Vista rápida").count() == 1 and pg.evaluate("location.hash") == here)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    box.fill("/estado en curso"); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
    notice = DB["messages"][-1]
    ok("la orden /estado cambia el proyecto y deja aviso en el chat",
       DB["projects"][0]["status"] == "en_curso" and notice.get("kind") == "system" and "En curso" in notice.get("content", ""), str(notice))

    n = len(LOG)
    pg.reload(wait_until="networkidle"); expect(pg.locator("aside").first.get_by_text("Ana Admin")).to_be_visible(); pg.wait_for_timeout(900)
    ok("tras recargar sigue en la misma ficha", pg.get_by_label("Nombre del proyecto").input_value() == "CRM de pacientes")
    ok("recargar no escribe nada", LOG[n:] == [], str(LOG[n:]))

    FAIL["table"] = "tasks"
    pg.get_by_role("button", name="Estado de la tarea").first.click(); pg.get_by_role("option", name="Completada").click(); pg.wait_for_timeout(1300)
    ok("fallo al guardar: avisa y recupera lo guardado", pg.get_by_text("No se pudo guardar").count() >= 1 and DB["tasks"][0]["status"] == "pendiente")
    FAIL["table"] = None

    nav("Formación"); pg.get_by_role("button", name="Nuevo documento").click(); pg.wait_for_timeout(300)
    pg.get_by_label("Título").fill("Guion de primera llamada"); pg.get_by_label("Contenido").fill("Saluda y pregunta."); pg.get_by_label("Título").click(); pg.wait_for_timeout(700)
    doc = DB["training_docs"][0] if DB["training_docs"] else {}
    ok("documento de formación guardado en su división", doc.get("title") == "Guion de primera llamada" and doc.get("body") == "Saluda y pregunta." and doc.get("division_id") == inmo, str(doc))

    # Prospección: subir el fichero de captura, repartir, llamar desde la cola de Hoy y pasar a oportunidad.
    nav("Prospección"); pg.wait_for_timeout(500)
    ok("prospección vacía invita a subir el fichero", pg.get_by_text("Todavía no hay empresas captadas").count() == 1)
    capture = [{"dedupeKey": f"domain:agencia{i}.example", "companyName": f"Agencia {i}", "city": "A Coruña", "postalCode": "15001", "phone": f"+34 600 000 00{i}",
                "email": f"hola@agencia{i}.example", "website": f"https://agencia{i}.example", "score": 60 + i * 10, "status": "qualified",
                "techSignals": {"realEstateSoftware": ["Inmovilla"] if i == 1 else []}, "scoreBreakdown": {"reasons": ["Email corporativo válido"]}} for i in (1, 2, 3)]
    capture.append({"companyName": "", "dedupeKey": "x"})
    with open("/tmp/prospects-inmobiliarias.json", "w") as f: json.dump(capture, f)
    pg.get_by_role("button", name="Subir empresas").first.click()
    pg.get_by_label("Fichero de la captura").set_input_files("/tmp/prospects-inmobiliarias.json"); pg.wait_for_timeout(300)
    ok("el fichero se lee antes de subir y avisa de lo que no entra", pg.get_by_text("3 empresas de inmobiliarias").count() == 1 and pg.get_by_text("1 fila sin nombre no se sube").count() == 1)
    pg.get_by_role("button", name="Subir 3 empresas").click(); pg.wait_for_timeout(900)
    ok("la subida crea la vertical y las empresas", len(DB["prospect_verticals"]) == 1 and DB["prospect_verticals"][0]["slug"] == "inmobiliarias"
       and len(DB["prospects"]) == 3 and pg.get_by_text("3 empresas nuevas").count() == 1, str(LOG[-2:]))
    pg.get_by_role("button", name="Ver la lista").click(); pg.wait_for_timeout(500)
    ok("la lista las enseña de más a menos nota", pg.locator('[id^="prospect-"]').count() == 3 and "Agencia 3" in pg.locator('[id^="prospect-"]').first.inner_text())
    nav("Empresas"); pg.get_by_role("button", name="Prospectos").click(); pg.wait_for_timeout(600)
    ok("Empresas enseña las mismas empresas captadas que Prospección", pg.get_by_text("empresas captadas").count() == 1 and pg.get_by_text("Agencia 3").count() >= 1)
    pg.locator("main, body").get_by_text("Agencia 3").first.click(); pg.wait_for_timeout(500)
    ok("y abre la misma ficha, con sus resultados de llamada", pg.get_by_role("dialog", name="Ficha de la empresa").get_by_role("button", name="No contesta").count() == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    pg.get_by_role("button", name="Filtrar y repartir en Prospección").click(); pg.wait_for_timeout(500)
    pg.locator('[id^="prospect-"]').first.get_by_role("button", name="Nota 90 de 100").click(); pg.wait_for_timeout(300)
    why = pg.get_by_role("dialog", name="De dónde sale la nota")
    ok("pulsar una nota enseña de dónde sale, sin abrir la ficha", why.get_by_text("Email corporativo válido").count() == 1
       and pg.get_by_role("dialog", name="Ficha de la empresa").count() == 0)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Qué es la nota").click(); pg.wait_for_timeout(300)
    ok("la «i» del filtro explica qué es la nota", pg.get_by_role("dialog", name="Qué es la nota").get_by_text("Fácil de contactar").count() == 1)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    pg.get_by_role("button", name="Programa", exact=True).click(); pg.get_by_role("option", name="Usa Inmovilla").click(); pg.wait_for_timeout(500)
    ok("el filtro de programa va a la base", pg.locator('[id^="prospect-"]').count() == 1 and pg.get_by_text("Agencia 1").count() >= 1)
    pg.get_by_role("button", name="Quitar filtros").click(); pg.wait_for_timeout(400)
    pg.get_by_role("button", name="Repartir", exact=True).click(); pg.wait_for_timeout(500)
    pg.get_by_label("Cuántas").fill("2"); pg.get_by_role("button", name="Repartir 2").click(); pg.wait_for_timeout(900)
    mine = [x for x in DB["prospects"] if x.get("assigned_to") == member]
    ok("repartir entrega las de mejor nota y lo apunta", sorted(x["company_name"] for x in mine) == ["Agencia 2", "Agencia 3"]
       and len([e for e in DB["prospect_events"] if e["kind"] == "assign"]) == 2, str(LOG[-3:]))
    nav("Hoy"); pg.get_by_role("button", name="Llamadas").click(); pg.wait_for_timeout(500)
    ok("la cola de Hoy trae lo repartido", pg.get_by_text("Tienes 2 llamadas para hoy").count() == 1)
    pg.get_by_role("button", name="Empezar a llamar").click(); pg.wait_for_timeout(400)
    card = pg.get_by_role("dialog", name="Ficha de la empresa")
    ok("la ficha abre con la mejor y su teléfono", card.get_by_role("heading", name="Agencia 3").count() == 1 and card.get_by_role("link", name="Llamar al +34 600 000 003").get_attribute("href") == "tel:+34600000003")
    card.get_by_role("button", name="No contesta").click(); pg.wait_for_timeout(900)
    a3 = next(x for x in DB["prospects"] if x["company_name"] == "Agencia 3")
    call = next((e for e in DB["prospect_events"] if e["kind"] == "call"), {})
    ok("«no contesta» apunta la llamada, programa el reintento y pasa a la siguiente",
       a3.get("attempts") == 1 and a3.get("last_outcome") == "no_answer" and a3.get("next_action_at") and call.get("member_id") == member
       and card.get_by_role("heading", name="Agencia 2").count() == 1, str(LOG[-3:]))
    card.get_by_role("button", name="Interesada").click(); card.get_by_placeholder("Nombre de la persona").fill("Marta Souto")
    card.get_by_role("button", name="Crear la oportunidad").click(); pg.wait_for_timeout(2600)
    a2 = next(x for x in DB["prospects"] if x["company_name"] == "Agencia 2")
    born = next((l for l in DB["leads"] if l.get("company_name") == "Agencia 2"), {})
    ok("«interesada» crea la oportunidad en su división y la enlaza", a2.get("status") == "promoted" and born.get("contact_name") == "Marta Souto"
       and born.get("division_id") == inmo and born.get("source") == "Prospección" and a2.get("promoted_lead_id") == born.get("id"), str((a2.get("status"), born)))
    # Calendario propio: la fecha del próximo paso de la oportunidad recién creada.
    card.get_by_role("button", name="Ver la oportunidad").click(); pg.wait_for_timeout(500)
    pg.get_by_role("button", name="Fecha del próximo paso").click(); pg.wait_for_timeout(300)
    picker = pg.get_by_role("dialog", name="Fecha del próximo paso")
    ok("la fecha se elige en un calendario propio", picker.get_by_role("button", name="Mes siguiente").count() == 1 and pg.locator('input[type="date"]').count() == 0)
    picker.get_by_role("button", name="Mañana", exact=True).click(); pg.wait_for_timeout(900)
    from datetime import date, timedelta
    ok("elegir «Mañana» guarda la fecha", born.get("next_follow_up") == (date.today() + timedelta(days=1)).isoformat(), str(born.get("next_follow_up")))
    # Rellamada a un día y una hora concretos, con el calendario dentro de la ficha.
    nav("Prospección"); pg.wait_for_timeout(400)
    pg.locator('[id^="prospect-"]').filter(has_text="Agencia 1").click(); pg.wait_for_timeout(400)
    card = pg.get_by_role("dialog", name="Ficha de la empresa")
    card.get_by_role("button", name="Volver a llamar").click(); card.get_by_role("button", name="Otro día y hora").click(); pg.wait_for_timeout(300)
    card.get_by_role("button", name="Mes siguiente").click(); pg.wait_for_timeout(200)
    card.locator('[data-day$="-15"]').click()
    card.get_by_role("group", name="Hora").get_by_role("button", name="12", exact=True).click()
    card.get_by_role("group", name="Minutos").get_by_role("button", name=":30").click()
    card.get_by_role("button", name="Apuntar la rellamada").click(); pg.wait_for_timeout(900)
    a1 = next(x for x in DB["prospects"] if x["company_name"] == "Agencia 1")
    at = datetime.fromisoformat(str(a1.get("next_action_at") or "1970-01-01T00:00:00Z").replace("Z", "+00:00")).astimezone()
    ok("la rellamada queda para el día y la hora elegidos, y quien llama se la queda",
       (at.day, at.hour, at.minute) == (15, 12, 30) and a1.get("last_outcome") == "callback" and a1.get("assigned_to") == member, str(a1.get("next_action_at")))
    # Deshacer la última llamada: la empresa vuelve a como estaba y la llamada queda tachada, no borrada.
    card.get_by_role("button", name="Deshacer").click(); pg.wait_for_timeout(900)
    a1 = next(x for x in DB["prospects"] if x["company_name"] == "Agencia 1")
    cb = next((e for e in DB["prospect_events"] if e.get("outcome") == "callback"), {})
    ok("deshacer la llamada devuelve la empresa a como estaba y la deja en el historial, firmada",
       a1.get("attempts") == 0 and a1.get("last_outcome") in ("", None) and a1.get("next_action_at") in (None, "") and cb.get("undone_by") == member and cb.get("undone_at")
       and card.get_by_text("Deshecha por Ana Admin").count() == 1, str((a1.get("attempts"), a1.get("last_outcome"), cb)))
    shut(); pg.get_by_role("button", name="Medición", exact=True).click(); pg.wait_for_timeout(500)
    ok("la medición cuenta las llamadas por persona, sin las deshechas", pg.get_by_text("Ana Admin").count() >= 1 and pg.get_by_text("1 · 50 %").count() == 1)

    pg.get_by_role("button", name="Cerrar sesión").click()
    expect(pg.get_by_role("heading", name="Bienvenido de nuevo")).to_be_visible()
    pg.get_by_label("Correo").fill("ana@error404.test"); pg.locator('form input[type="password"]').fill("mala")
    pg.locator("form button[type=submit]").click()
    expect(pg.get_by_text("Correo o contraseña incorrectos.")).to_be_visible()
    pg.locator('form input[type="password"]').fill("secreto-123"); pg.locator("form button[type=submit]").click()
    expect(pg.locator("aside").first.get_by_text("Ana Admin")).to_be_visible()
    ok("cerrar sesión, error de contraseña y volver a entrar", True)

    nav("Equipo")
    pg.get_by_label("Correo de la persona").fill("Berto@error404.test")
    pg.get_by_role("button", name="Invitar").click(); pg.wait_for_timeout(600)
    ok("Dirección invita desde Equipo", len(DB["workspace_invites"]) == 1 and DB["workspace_invites"][0]["email"] == "berto@error404.test"
       and pg.get_by_text("Pendiente · Captación y cuentas").count() == 1)
    pg.get_by_label("Correo de la persona").fill("berto@error404.test")
    pg.get_by_role("button", name="Invitar").click(); pg.wait_for_timeout(300)
    ok("no duplica invitaciones", len(DB["workspace_invites"]) == 1 and pg.get_by_text("ya tiene una invitación pendiente").count() == 1)
    ctx.close()

    n = len(LOG)
    ctx, pg, errs2 = new_ctx()
    pg.goto(APP, wait_until="networkidle")
    pg.get_by_role("button", name="Crear cuenta").first.click()
    pg.get_by_label("Nombre y apellidos").fill("Berto Comercial"); pg.get_by_label("Correo").fill("berto@error404.test"); pg.locator('form input[type="password"]').fill("secreto-456")
    pg.locator("form button[type=submit]").click()
    expect(pg.locator("aside").first.get_by_text("Berto Comercial")).to_be_visible()
    side(pg).get_by_text("Empresas", exact=True).first.click(); pg.wait_for_timeout(500)
    ok("invitado entra directo y ve los datos de la división", pg.get_by_text("Clínica Sol").count() >= 1 and len(DB["workspace_members"]) == 2)
    ok("el invitado no duplica divisiones", len(DB["divisions"]) == 3 and LOG[n:] == [], str(LOG[n:]))
    side(pg).get_by_text("Equipo", exact=True).first.click(); pg.wait_for_timeout(400)
    ok("quien no es Dirección no puede invitar", pg.get_by_text("Solo Dirección puede invitar").count() == 1 and pg.get_by_role("button", name="Invitar").count() == 0)
    ok("sin errores de página", errs == [] and errs2 == [], str((errs + errs2)[:3]))
    b.close()
print("RESULTADO:", "TODO OK" if RESULT["fail"] == 0 else f'{RESULT["fail"]} FALLOS')
