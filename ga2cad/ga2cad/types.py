from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np


@dataclass(slots=True)
class ParsedImage:
    source_path: Path
    original: np.ndarray
    gray: np.ndarray
    binary: np.ndarray
    edges: np.ndarray


@dataclass(slots=True)
class DrawingView:
    name: str
    bbox: tuple[int, int, int, int]  # x, y, w, h
    image: np.ndarray


@dataclass(slots=True)
class OCRToken:
    text: str
    confidence: float
    bbox: tuple[int, int, int, int]  # x, y, w, h


@dataclass(slots=True)
class ShapeFeature:
    view: str
    kind: str
    bbox: tuple[int, int, int, int]
    params: dict[str, float] = field(default_factory=dict)


@dataclass(slots=True)
class UnifiedGeometry:
    dimensions: dict[str, float]
    features: list[ShapeFeature]
    metadata: dict[str, Any] = field(default_factory=dict)
