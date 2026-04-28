from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


TransformerType = Literal["CT", "PT"]


class CTRatio(BaseModel):
    primary: List[int] = Field(default_factory=list)
    secondary: int = 1


class PTRatio(BaseModel):
    primary: str
    secondary: str


class CoreInfo(BaseModel):
    purpose: str
    accuracy_class: str
    burden_va: Optional[float] = None


class NormalizedData(BaseModel):
    type: TransformerType
    voltage_kv: Optional[float] = None
    frequency_hz: Optional[float] = None
    phase: Optional[str] = "Single"
    cooling: Optional[str] = "Oil Cooled"
    installation: Optional[str] = "Outdoor"
    ct_ratio: Optional[CTRatio] = None
    pt_ratio: Optional[PTRatio] = None
    cores: List[CoreInfo] = Field(default_factory=list)
    dimensions_mm: Dict[str, float] = Field(default_factory=dict)
    insulation_level: Optional[str] = None
    short_circuit_rating: Optional[str] = None
    boq_reference: Dict[str, str] = Field(default_factory=dict)
    bom_items: List[Dict[str, str]] = Field(default_factory=list)


class IngestionResult(BaseModel):
    extracted_data: NormalizedData
    confidence_score: float
    model_ready: bool
    selected_pages: Dict[str, List[int]] = Field(default_factory=dict)
    highlight_regions: List[Dict[str, int]] = Field(default_factory=list)
    correction_template: Dict[str, object] = Field(default_factory=dict)
