"""Geo helpers for SQLite: no spatial extension needed.

"What's near the player" = an indexed bounding-box filter on plain lat/lng columns
(cheap, done in SQL), followed by an exact great-circle distance in Python on the
few rows that survive. At Riyadh scale (tens of spots, hundreds of spawns) this is
effectively instant, and catch checks (~50 m) use `distance_m` server-side.
"""
import math

EARTH_RADIUS_M = 6_371_008.8
_M_PER_DEG_LAT = math.pi * EARTH_RADIUS_M / 180  # ~111 195 m


def distance_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Haversine distance in metres."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(a))


def bounding_box(lat: float, lng: float, radius_m: float) -> tuple[float, float, float, float]:
    """(min_lat, max_lat, min_lng, max_lng) that fully contains the circle. Not for use near the poles."""
    dlat = radius_m / _M_PER_DEG_LAT
    dlng = radius_m / (_M_PER_DEG_LAT * math.cos(math.radians(lat)))
    return lat - dlat, lat + dlat, lng - dlng, lng + dlng


def within_radius_clause(lat_col, lng_col, lat: float, lng: float, radius_m: float):
    """SQLAlchemy filter for the bounding box; follow with `distance_m` for the exact check."""
    min_lat, max_lat, min_lng, max_lng = bounding_box(lat, lng, radius_m)
    return lat_col.between(min_lat, max_lat) & lng_col.between(min_lng, max_lng)
