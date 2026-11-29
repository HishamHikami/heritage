import pytest

from app.core.geo import bounding_box, distance_m

MASMAK = (24.63117, 46.71334)
DIRIYAH_TURAIF = (24.73359, 46.57529)


def test_distance_known_points():
    # Masmak Fortress -> At-Turaif (Diriyah) is roughly 17.7 km
    assert distance_m(*MASMAK, *DIRIYAH_TURAIF) == pytest.approx(17_700, rel=0.02)
    assert distance_m(*MASMAK, *MASMAK) == 0


def test_fifty_metres_north():
    # 50 m north ~= 0.00045 degrees of latitude
    assert distance_m(*MASMAK, MASMAK[0] + 0.00045, MASMAK[1]) == pytest.approx(50, abs=0.5)


def test_bounding_box_contains_circle():
    min_lat, max_lat, min_lng, max_lng = bounding_box(*MASMAK, 50)
    assert distance_m(*MASMAK, max_lat, MASMAK[1]) == pytest.approx(50, abs=0.1)
    assert distance_m(*MASMAK, MASMAK[0], max_lng) == pytest.approx(50, abs=0.1)
    assert min_lat < MASMAK[0] < max_lat and min_lng < MASMAK[1] < max_lng
