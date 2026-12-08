"""Perencanaan rute multi tujuan: Sesuai Urutan dan Otomatis (Greedy)."""
import math

from dijkstra import dijkstra, reconstruct_path


def greedy_order(graph, start, destinations):
    """Nearest neighbor: dari posisi sekarang, selalu ke tujuan terdekat
    (berdasarkan jarak terpendek Dijkstra), ulangi sampai semua dikunjungi."""
    remaining = list(destinations)
    order, current = [], start
    while remaining:
        dist, _ = dijkstra(graph, current)
        nearest = min(remaining, key=lambda d: dist[d])
        order.append(nearest)
        remaining.remove(nearest)
        current = nearest
    return order


def plan_route(graph, start, destinations, mode):
    """mode: 'order' (sesuai urutan input) atau 'greedy' (otomatis)."""
    if start not in graph.nodes:
        raise ValueError("Titik jemput tidak dikenal.")
    if not destinations:
        raise ValueError("Pilih minimal satu titik antar.")
    if len(set(destinations)) != len(destinations) or start in destinations:
        raise ValueError("Titik tidak boleh dipilih dua kali.")
    for d in destinations:
        if d not in graph.nodes:
            raise ValueError(f"Titik tidak dikenal: {d}")
    if mode not in ("order", "greedy"):
        raise ValueError("Mode harus 'order' atau 'greedy'.")

    order = list(destinations) if mode == "order" else greedy_order(graph, start, destinations)

    legs, total, current = [], 0.0, start
    for target in order:
        dist, prev = dijkstra(graph, current)
        if math.isinf(dist[target]):
            raise ValueError(f"Tidak ada jalur dari {current} ke {target}.")
        path = reconstruct_path(prev, target)
        legs.append({
            "from": current,
            "to": target,
            "distance_km": round(dist[target], 3),
            "path": path,
            "coords": [[graph.nodes[n]["lat"], graph.nodes[n]["lng"]] for n in path],
        })
        total += dist[target]
        current = target

    return {"mode": mode, "start": start, "order": order,
            "legs": legs, "total_km": round(total, 3)}
