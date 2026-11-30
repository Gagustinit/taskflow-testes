#!/usr/bin/env python3
"""Gera docs/casos-de-teste.md e o relatório final em PDF (reports/Relatorio-Final-de-Testes.pdf).

Fontes (nada é digitado à mão):
  - docs/casos-de-teste.json     catálogo de casos
  - reports/node-tests.xml       resultado JUnit (unitários + integração)
  - reports/node-tests.txt       saída com a cobertura
  - reports/playwright.json      resultado do Playwright (API + E2E)
  - docs/execucao-manual.json    ficha preenchida na execução manual
"""
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (PageBreak, Paragraph, SimpleDocTemplate, Spacer,
                                Table, TableStyle)

ROOT = Path(__file__).resolve().parent.parent
CASES = json.loads((ROOT / "docs/casos-de-teste.json").read_text(encoding="utf-8"))
MANUAL = json.loads((ROOT / "docs/execucao-manual.json").read_text(encoding="utf-8"))
REPO_URL = (ROOT / "docs/repo-url.txt").read_text().strip() if (ROOT / "docs/repo-url.txt").exists() else "(preencher após publicar no GitHub)"

ID_RE = re.compile(r"\bCT-[A-Z]\d{2}\b")


# ---------------------------------------------------------------- resultados
def read_junit():
    path = ROOT / "reports/node-tests.xml"
    out = {}
    if not path.exists():
        return out
    for tc in ET.parse(path).getroot().iter("testcase"):
        m = ID_RE.search(tc.get("name", ""))
        if not m:
            continue
        failed = tc.find("failure") is not None or tc.find("error") is not None
        out[m.group(0)] = "FALHOU" if failed else "PASSOU"
    return out


def read_playwright():
    path = ROOT / "reports/playwright.json"
    out = {}
    if not path.exists():
        return out, None

    def walk(suite):
        for spec in suite.get("specs", []):
            m = ID_RE.search(spec.get("title", ""))
            if m:
                out[m.group(0)] = "PASSOU" if spec.get("ok") else "FALHOU"
        for child in suite.get("suites", []):
            walk(child)

    data = json.loads(path.read_text(encoding="utf-8"))
    for s in data.get("suites", []):
        walk(s)
    return out, data.get("stats", {}).get("duration")


def read_coverage():
    path = ROOT / "reports/node-tests.txt"
    if not path.exists():
        return None
    rows = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"ℹ\s+(\S+\.js|all files)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)\s+\|\s+([\d.]+)", line)
        if m:
            rows[m.group(1)] = tuple(float(m.group(i)) for i in (2, 3, 4))
    return rows or None


auto_results = {**read_junit(), **read_playwright()[0]}
pw_duration = read_playwright()[1]
coverage = read_coverage()


def status_of(case):
    if case["exec"] == "Automatizada":
        return auto_results.get(case["id"], "NÃO EXECUTADO")
    return MANUAL.get(case["id"], {}).get("status", "PENDENTE") or "PENDENTE"


for c in CASES:
    c["status"] = status_of(c)

NIVEIS = ["Unitário", "Integração", "API", "E2E", "Manual"]
LABEL = {"Unitário": "Unitário (Node test runner)", "Integração": "Integração (Node test runner)",
         "API": "API (Playwright)", "E2E": "E2E (Playwright)", "Manual": "Manual (execução humana)"}


# ---------------------------------------------------------------- markdown
def write_markdown():
    lines = ["# Casos de teste – TaskFlow", "",
             "Gerado automaticamente a partir de `docs/casos-de-teste.json` (`npm run report`).", "",
             "Legenda de execução: **Automatizada** = roda no CI a cada push; **Manual** = roteiro executado por uma pessoa.", ""]
    for nivel in NIVEIS:
        group = [c for c in CASES if c["nivel"] == nivel]
        lines += [f"## {LABEL[nivel]} – {len(group)} casos", ""]
        for c in group:
            lines += [f"### {c['id']} – {c['titulo']}", "",
                      f"- **Módulo:** {c['modulo']}",
                      f"- **Prioridade:** {c['prioridade']}",
                      f"- **Execução:** {c['exec']}" + (f" (`{c['arquivo']}`)" if c.get("arquivo") else ""),
                      f"- **Pré-condições:** {c['pre']}",
                      "- **Passos:**"]
            lines += [f"  {i}. {p}" for i, p in enumerate(c["passos"], 1)]
            lines += [f"- **Resultado esperado:** {c['esperado']}"]
            if c.get("relacionado"):
                lines += [f"- **Relacionado a:** {c['relacionado']}"]
            lines += [""]
    (ROOT / "docs/casos-de-teste.md").write_text("\n".join(lines), encoding="utf-8")


# ---------------------------------------------------------------- pdf
styles = getSampleStyleSheet()
H1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=17, spaceAfter=8, textColor=colors.HexColor("#1f2a5a"))
H2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=12.5, spaceBefore=10, spaceAfter=5, textColor=colors.HexColor("#1f2a5a"))
BODY = ParagraphStyle("B", parent=styles["BodyText"], fontSize=9.5, leading=13)
SMALL = ParagraphStyle("S", parent=BODY, fontSize=8, leading=10)
CELL = ParagraphStyle("C", parent=BODY, fontSize=7.8, leading=9.6)
CELLB = ParagraphStyle("CB", parent=CELL, fontName="Helvetica-Bold")
TITLE = ParagraphStyle("T", parent=styles["Title"], fontSize=24, textColor=colors.HexColor("#1f2a5a"), alignment=TA_CENTER)
SUB = ParagraphStyle("Sub", parent=BODY, fontSize=11, alignment=TA_CENTER, textColor=colors.HexColor("#555555"))

OK = colors.HexColor("#2b8a3e")
BAD = colors.HexColor("#c92a2a")
PEND = colors.HexColor("#e67700")
HEAD = colors.HexColor("#1f2a5a")
ZEBRA = colors.HexColor("#f3f5fb")


def status_color(s):
    return OK if s == "PASSOU" else BAD if s == "FALHOU" else PEND


def p(text, style=CELL):
    return Paragraph(text, style)


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def table(data, widths, extra=None, repeat=1):
    t = Table(data, colWidths=widths, repeatRows=repeat)
    st = [("BACKGROUND", (0, 0), (-1, 0), HEAD), ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
          ("VALIGN", (0, 0), (-1, -1), "TOP"), ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#c8cde0")),
          ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ZEBRA]),
          ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]
    t.setStyle(TableStyle(st + (extra or [])))
    return t


def hdr(*cols):
    return [Paragraph(f'<font color="white"><b>{c}</b></font>', CELL) for c in cols]


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 7.5)
    canvas.setFillColor(colors.grey)
    canvas.drawString(2 * cm, 1.1 * cm, "TaskFlow – Relatório Final de Testes")
    canvas.drawRightString(A4[0] - 2 * cm, 1.1 * cm, f"Página {doc.page}")
    canvas.restoreState()


def build_pdf(out):
    doc = SimpleDocTemplate(str(out), pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm,
                            topMargin=1.8 * cm, bottomMargin=1.8 * cm, title="TaskFlow – Relatório Final de Testes")
    W = A4[0] - 4 * cm
    s = []
    total = len(CASES)
    auto = [c for c in CASES if c["exec"] == "Automatizada"]
    manual = [c for c in CASES if c["exec"] == "Manual"]
    a_pass = sum(c["status"] == "PASSOU" for c in auto)
    a_fail = sum(c["status"] == "FALHOU" for c in auto)
    m_pass = sum(c["status"] == "PASSOU" for c in manual)
    m_fail = sum(c["status"] == "FALHOU" for c in manual)
    m_pend = len(manual) - m_pass - m_fail

    # ---- capa
    s += [Spacer(1, 3 * cm), Paragraph("TaskFlow", TITLE), Spacer(1, 4),
          Paragraph("Relatório Final de Testes – Pirâmide de Testes", SUB), Spacer(1, 1.2 * cm)]
    cover = [[p("<b>Projeto</b>", BODY), p("TaskFlow – gerenciador de tarefas (API REST em Node.js + front-end web)", BODY)],
             [p("<b>Repositório</b>", BODY), p(esc(REPO_URL), BODY)],
             [p("<b>Integrantes</b>", BODY), p("(preencher: nomes do grupo)", BODY)],
             [p("<b>Data do relatório</b>", BODY), p(datetime.now().strftime("%d/%m/%Y"), BODY)],
             [p("<b>Ferramentas</b>", BODY), p("Node.js 22 (node:test + node:assert), Playwright (API e E2E), GitHub Actions (CI)", BODY)]]
    t = Table(cover, colWidths=[4 * cm, W - 4 * cm])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#c8cde0")),
                           ("BACKGROUND", (0, 0), (0, -1), ZEBRA), ("TOPPADDING", (0, 0), (-1, -1), 6),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    s += [t, PageBreak()]

    # ---- 1. resumo
    s += [Paragraph("1. Resumo executivo", H1)]
    s.append(Paragraph(
        f"Foram especificados <b>{total} casos de teste</b>. <b>{len(auto)}</b> são <b>automatizados</b> "
        f"(executados pelo CI a cada push) e <b>{len(manual)}</b> são <b>manuais</b> (roteiro executado por uma pessoa). "
        f"Dos automatizados, <b>{a_pass} passaram</b> e <b>{a_fail} falharam</b> na última execução registrada neste relatório. "
        f"Dos manuais, <b>{m_pass} passaram</b>, <b>{m_fail} falharam</b> e <b>{m_pend} estão pendentes de execução</b>.", BODY))
    s.append(Spacer(1, 6))

    rows = [hdr("Nível da pirâmide", "Ferramenta", "Tipo de execução", "Casos", "Passou", "Falhou", "Pendente")]
    ferr = {"Unitário": "node:test (mocks)", "Integração": "node:test (HTTP real)", "API": "Playwright request",
            "E2E": "Playwright (Chromium)", "Manual": "Navegador + roteiro"}
    extra = []
    for i, n in enumerate(NIVEIS, 1):
        g = [c for c in CASES if c["nivel"] == n]
        ps = sum(c["status"] == "PASSOU" for c in g)
        fl = sum(c["status"] == "FALHOU" for c in g)
        rows.append([p(f"<b>{n}</b>"), p(ferr[n]), p("MANUAL" if n == "Manual" else "AUTOMATIZADA"),
                     p(str(len(g))), p(str(ps)), p(str(fl)), p(str(len(g) - ps - fl))])
        extra.append(("TEXTCOLOR", (2, i), (2, i), PEND if n == "Manual" else OK))
    rows.append([p("<b>Total</b>"), p(""), p(""), p(f"<b>{total}</b>"),
                 p(f"<b>{a_pass + m_pass}</b>"), p(f"<b>{a_fail + m_fail}</b>"),
                 p(f"<b>{total - a_pass - a_fail - m_pass - m_fail}</b>")])
    s.append(table(rows, [3 * cm, 3.6 * cm, 3.2 * cm, 1.5 * cm, 1.7 * cm, 1.7 * cm, 2.3 * cm], extra))
    s.append(Spacer(1, 8))

    if coverage and "all files" in coverage:
        l, b, f = coverage["all files"]
        s.append(Paragraph(f"<b>Cobertura (unitários + integração):</b> {l:.1f}% das linhas, {b:.1f}% dos ramos, {f:.1f}% das funções.", BODY))
    if pw_duration:
        s.append(Paragraph(f"<b>Tempo da suíte Playwright (API + E2E):</b> {pw_duration / 1000:.1f} s.", BODY))

    # ---- 2. estratégia
    s += [Paragraph("2. Estratégia e pirâmide de testes", H1),
          Paragraph("A distribuição segue a pirâmide: muitos testes rápidos na base e poucos, mais lentos e mais caros, no topo.", BODY),
          Spacer(1, 4)]
    strat = [hdr("Camada", "O que valida", "Por que existe"),
             [p("<b>Unitários</b> (base)"), p("Validadores e regras do TaskService isoladas, com repositório falso (mock) e relógio fixo."), p("Feedback em milissegundos e localização exata do defeito.")],
             [p("<b>Integração</b> (meio)"), p("Serviço + repositório reais; servidor HTTP real em porta efêmera, sem navegador."), p("Garante que as peças funcionam juntas e que o contrato HTTP (códigos e JSON) é respeitado.")],
             [p("<b>API – Playwright</b> (topo)"), p("Requisições reais contra o sistema iniciado como em produção."), p("Valida o contrato ponta a ponta no mesmo ambiente do E2E.")],
             [p("<b>E2E – Playwright</b> (topo)"), p("Usuário simulado no Chromium: formulário, lista, filtros, contadores, falha de rede."), p("Única camada que prova que front-end e back-end funcionam juntos para o usuário.")],
             [p("<b>Manual</b>"), p("Fluxos principais, responsividade, teclado e segurança exploratória (XSS)."), p("Cobre o que é subjetivo ou caro de automatizar e confirma o comportamento visualmente.")]]
    s.append(table(strat, [3.2 * cm, 7.2 * cm, W - 10.4 * cm]))
    s.append(Spacer(1, 6))
    s.append(Paragraph("<b>Isolamento:</b> os testes de API/E2E usam a rota <font face='Courier'>POST /api/test/reset</font>, "
                       "habilitada apenas com <font face='Courier'>ENABLE_TEST_ROUTES=1</font>, para começar cada teste com o sistema limpo.", BODY))

    # ---- 3. pipeline
    s += [Paragraph("3. Pipeline de CI (GitHub Actions)", H1),
          Paragraph("Arquivo <font face='Courier'>.github/workflows/ci.yml</font>, disparado em push e pull request na <i>main</i>:", BODY),
          Paragraph("• <b>Job 1 – Unitários + Integração:</b> instala dependências, roda <font face='Courier'>npm run test:coverage</font> e publica os resultados.<br/>"
                    "• <b>Job 2 – E2E + API:</b> só roda se o job 1 passar; instala o Chromium e roda <font face='Courier'>npm run test:e2e</font>, publicando relatório HTML, traces e screenshots de falhas como artefatos.", BODY),
          Paragraph("Se qualquer teste falhar, o pipeline fica vermelho e bloqueia a integração.", BODY)]

    # ---- 4. cobertura
    if coverage:
        s += [Paragraph("4. Cobertura de código (unitários + integração)", H1)]
        rows = [hdr("Arquivo", "Linhas %", "Ramos %", "Funções %")]
        for name, (l, b, f) in coverage.items():
            rows.append([p(name), p(f"{l:.1f}"), p(f"{b:.1f}"), p(f"{f:.1f}")])
        s.append(table(rows, [6 * cm, 3 * cm, 3 * cm, 3 * cm]))
        s.append(Paragraph("As linhas não cobertas são tratamentos de erro raros (corpo acima de 100 KB, erro 500 inesperado, método HTTP não suportado em rota existente) – decisão consciente, registrada como melhoria futura.", SMALL))

    # ---- 5. execução
    s += [PageBreak(), Paragraph("5. Execução: o que foi automatizado e o que foi manual", H1),
          Paragraph("A coluna <b>Execução</b> deixa explícito como cada caso é executado. Os status dos automatizados vêm dos arquivos de resultado "
                    "gerados pelas próprias ferramentas (JUnit e JSON do Playwright). Os status dos manuais vêm da ficha "
                    "<font face='Courier'>docs/execucao-manual.json</font>.", BODY), Spacer(1, 6)]
    for n in NIVEIS:
        g = [c for c in CASES if c["nivel"] == n]
        tipo = "MANUAL" if n == "Manual" else "AUTOMATIZADA"
        s.append(Paragraph(f"5.{NIVEIS.index(n) + 1} {LABEL[n]} – {len(g)} casos – <font color='{'#e67700' if n == 'Manual' else '#2b8a3e'}'>{tipo}</font>", H2))
        rows = [hdr("ID", "Caso de teste", "Prior.", "Execução", "Status")]
        extra = []
        for i, c in enumerate(g, 1):
            rows.append([p(f"<b>{c['id']}</b>"), p(esc(c["titulo"])), p(c["prioridade"]),
                         p("Manual" if c["exec"] == "Manual" else "Automatizada"), p(f"<b>{c['status']}</b>")])
            extra.append(("TEXTCOLOR", (4, i), (4, i), status_color(c["status"])))
        t = table(rows, [1.6 * cm, W - 1.6 * cm - 1.4 * cm - 2.3 * cm - 2.2 * cm, 1.4 * cm, 2.3 * cm, 2.2 * cm], extra)
        s.append(t)

    # ---- 6. manual detalhado
    s += [PageBreak(), Paragraph("6. Testes manuais – roteiro e registro de execução", H1)]
    pend = [c for c in manual if c["status"] == "PENDENTE"]
    if pend:
        s.append(Paragraph(f"<b>Atenção:</b> {len(pend)} de {len(manual)} casos manuais ainda constam como <b>PENDENTE</b>. "
                           "Eles só passam a PASSOU/FALHOU depois que alguém executa o roteiro e registra o resultado na ficha de execução.", BODY))
        s.append(Spacer(1, 4))
    for c in manual:
        reg = MANUAL.get(c["id"], {})
        steps = "<br/>".join(f"{i}. {esc(x)}" for i, x in enumerate(c["passos"], 1))
        rows = [[p("<b>ID / Caso</b>"), p(f"<b>{c['id']}</b> – {esc(c['titulo'])}")],
                [p("<b>Pré-condições</b>"), p(esc(c["pre"]))],
                [p("<b>Passos</b>"), p(steps)],
                [p("<b>Resultado esperado</b>"), p(esc(c["esperado"]))],
                [p("<b>Relacionado</b>"), p(esc(c.get("relacionado", "")))],
                [p("<b>Resultado</b>"), p(f"<b>{c['status']}</b> – executor: {esc(reg.get('executor') or '—')} – data: {esc(reg.get('data') or '—')}<br/>"
                                          f"Obtido: {esc(reg.get('resultado_obtido') or '—')}")]]
        t = Table(rows, colWidths=[3.2 * cm, W - 3.2 * cm])
        t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#c8cde0")), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                               ("BACKGROUND", (0, 0), (0, -1), ZEBRA), ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e7ebf8")),
                               ("TEXTCOLOR", (1, 5), (1, 5), status_color(c["status"])),
                               ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
        s += [t, Spacer(1, 7)]

    # ---- 7. rastreabilidade
    s += [Paragraph("7. Defeitos, limitações e próximos passos", H1)]
    bad = [c for c in CASES if c["status"] == "FALHOU"]
    if bad:
        s.append(Paragraph("<b>Casos que falharam:</b> " + ", ".join(c["id"] for c in bad), BODY))
    else:
        s.append(Paragraph("Nenhum defeito foi encontrado pelos casos executados até aqui.", BODY))
    s.append(Paragraph(
        "• O repositório é em memória: os dados se perdem ao reiniciar o servidor (decisão de escopo; os testes dependem do <i>reset</i>).<br/>"
        "• O E2E roda apenas em Chromium; ampliar para Firefox e WebKit é um próximo passo simples no <i>playwright.config.js</i>.<br/>"
        "• Não há testes de carga/performance nem de acessibilidade automatizada (apenas verificação manual de teclado em CT-M08).<br/>"
        "• Cobertura de ramos de erro 500 e de limite de corpo da requisição pode ser adicionada com testes unitários dedicados.", BODY))

    doc.build(s, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    write_markdown()
    out = ROOT / "reports/Relatorio-Final-de-Testes.pdf"
    out.parent.mkdir(exist_ok=True)
    build_pdf(out)
    missing = [c["id"] for c in CASES if c["exec"] == "Automatizada" and c["status"] == "NÃO EXECUTADO"]
    if missing:
        print("AVISO: casos automatizados sem resultado:", ", ".join(missing), file=sys.stderr)
    print(f"OK: {out}")
