"""Graph tak berarah berbobot (adjacency list)."""
import json
import math
from pathlib import Path


def haversine_km(lat1, lng1, lat2, lng2):
    """Jarak garis lurus dua koordinat di permukaan bumi, dalam km."""
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class Graph:
    def __init__(self):
        self.nodes = {}  # id -> {"id", "name", "lat", "lng"}
        self.adj = {}    # id -> [(tetangga, bobot_km), ...]

    def add_node(self, node_id, name, lat, lng):
        self.nodes[node_id] = {"id": node_id, "name": name, "lat": lat, "lng": lng}
        self.adj.setdefault(node_id, [])

    def add_edge(self, a, b, weight=None):
        """Tambah ruas dua arah. Bobot default = jarak haversine antar node."""
        if a not in self.nodes or b not in self.nodes:
            raise ValueError(f"Node tidak dikenal pada ruas: {a} - {b}")
        if weight is None:
            na, nb = self.nodes[a], self.nodes[b]
            weight = haversine_km(na["lat"], na["lng"], nb["lat"], nb["lng"])
        self.adj[a].append((b, weight))
        self.adj[b].append((a, weight))

    def edges(self):
        """Daftar ruas unik (a, b, bobot)."""
        seen, out = set(), []
        for a, neighbors in self.adj.items():
            for b, w in neighbors:
                key = tuple(sorted((a, b)))
                if key not in seen:
                    seen.add(key)
                    out.append((a, b, w))
        return out

    @classmethod
    def from_files(cls, locations_path, roads_path):
        g = cls()
        for n in json.loads(Path(locations_path).read_text(encoding="utf-8")):
            g.add_node(n["id"], n["name"], n["lat"], n["lng"])
        for road in json.loads(Path(roads_path).read_text(encoding="utf-8")):
            g.add_edge(*road)  # [a, b] atau [a, b, bobot_km]
        return g
