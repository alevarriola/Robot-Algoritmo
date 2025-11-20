from __future__ import annotations
from pydantic import BaseModel, Field, validator
from typing import List, Literal, Optional, Union

OpMove = Literal["FORWARD", "BACK", "LEFT", "RIGHT"]

class Step(BaseModel):
    op: OpMove
    n: Optional[int] = None
    deg: Optional[int] = None

    @validator("n")
    def validate_n(cls, v, values):
        if values.get("op") in ("FORWARD", "BACK"):
            if v is None:
                raise ValueError("Para FORWARD/BACK se requiere 'n'")
            if not (1 <= v <= 10):
                raise ValueError("'n' debe estar entre 1 y 10")
        return v

    @validator("deg")
    def validate_deg(cls, v, values):
        if values.get("op") in ("LEFT", "RIGHT"):
            if v is None:
                raise ValueError("Para LEFT/RIGHT se requiere 'deg'")
            if v not in (90, 180, 270):
                raise ValueError("'deg' debe ser 90, 180 o 270")
        return v

class SubmissionIn(BaseModel):
    team: str = Field(..., min_length=1, max_length=64)
    steps: List[Step] = Field(..., min_items=1, max_items=100)

class SubmissionOut(BaseModel):
    id: str
    team: str
    steps: List[Step]
    ts: float

