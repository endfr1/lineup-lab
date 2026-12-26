from pathlib import Path

root = Path(__file__).resolve().parent

def read(name):
    return (root/name).read_text(encoding="utf8")

html = read("index.html").replace('<link rel="stylesheet" href="lab.css">', '<style>'+read("lab.css")+'</style>')
for name in ["stats.js", "engine.js", "lab.js"]:
    html = html.replace(f'<script defer src="{name}"></script>', '')
    html = html.replace('</body>', '<script>'+read(name)+'</script></body>')
(root/"Lineup-Lab.html").write_text(html, encoding="utf8")
