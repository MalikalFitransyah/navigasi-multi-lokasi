"""Server Flask: melayani frontend dan API rute.
Jalankan dari root proyek:  python backend/app.py
"""
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from graph import Graph
from routing import plan_route

ROOT = Path(__file__).resolve().parent.parent
graph = Graph.from_files(ROOT / "data" / "locations.json", ROOT / "data" / "roads.json")

app = Flask(__name__, static_folder=None)


@app.get("/")
def index():
    return send_from_directory(ROOT / "frontend", "index.html")


@app.get("/<path:filename>")
def frontend_files(filename):
    return send_from_directory(ROOT / "frontend", filename)


@app.get("/api/graph")
def api_graph():
    return jsonify({
        "nodes": list(graph.nodes.values()),
        "edges": [{"a": a, "b": b, "km": round(w, 3)} for a, b, w in graph.edges()],
    })


def _body():
    data = request.get_json(silent=True) or {}
    return data.get("start"), data.get("destinations") or []


@app.post("/api/route")
def api_route():
    start, dests = _body()
    mode = (request.get_json(silent=True) or {}).get("mode", "order")
    try:
        return jsonify(plan_route(graph, start, dests, mode))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@app.post("/api/compare")
def api_compare():
    start, dests = _body()
    try:
        return jsonify({
            "order": plan_route(graph, start, dests, "order"),
            "greedy": plan_route(graph, start, dests, "greedy"),
        })
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    app.run(debug=True, port=5000)
