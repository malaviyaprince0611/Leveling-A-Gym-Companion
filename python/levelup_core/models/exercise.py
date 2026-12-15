from dataclasses import dataclass
from typing import List, Optional

@dataclass
class Exercise:
    id: str
    name: str
    muscles: List[str]
    category: str
    difficulty: str
    equipment: str
