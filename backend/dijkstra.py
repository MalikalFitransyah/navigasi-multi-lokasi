"""Algoritma Dijkstra memakai min-heap (heapq). Kompleksitas O((V + E) log V)."""
import heapq
import math


def dijkstra(graph, source):
    """Kembalikan (dist, prev): jarak terpendek dari source ke semua node
    dan penunjuk node sebelumnya untuk menyusun ulang jalurnya."""
    dist = {n: math.inf for n in graph.nodes}
    prev = {n: None for n in graph.nodes}
    dist[source] = 0.0
    pq = [(0.0, source)]  # (jarak sementara, node)

    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:  # entri usang, sudah ada jalur yang lebih pendek
            continue
        for v, w in graph.adj[u]:
            nd = d + w
            if nd < dist[v]:  # relaksasi ruas u -> v
                dist[v] = nd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    return dist, prev


def reconstruct_path(prev, target):
    """Susun jalur source -> target dari penunjuk prev."""
    path = []
    node = target
    while node is not None:
        path.append(node)
        node = prev[node]
    path.reverse()
    return path
