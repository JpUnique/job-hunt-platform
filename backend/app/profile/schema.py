"""The master profile is the single source of truth.

Every line that can appear in a tailored CV is a fact here, with a stable id.
Tailoring may only reorder, select and reword these facts; it can never add new ones.
"""

from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, Field, StringConstraints

from app.schema_base import CamelModel

# A fact JP has not yet confirmed. The truth check warns when one is used.
Verification = Literal["confirmed", "unconfirmed"]
Slug = Annotated[str, StringConstraints(pattern=r"^[a-z0-9-]+$")]


def _url(value: str) -> str:
    if not urlsplit(value).scheme:
        raise ValueError("not a URL")
    return value


# Validated but never rewritten: the CV must print exactly what the profile says.
Url = Annotated[str, AfterValidator(_url)]
Email = Annotated[str, StringConstraints(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]


class Bullet(CamelModel):
    id: Slug
    text: str = Field(min_length=1)
    skills: list[str] = []  # what this bullet is evidence for (used for matching)
    metrics: list[str] = []  # numbers in the text; a rewrite must keep them
    status: Verification = "confirmed"


class Role(CamelModel):
    id: Slug
    title: str
    company: str
    start: str  # display text, e.g. "March 2026"
    end: str  # e.g. "Present"
    bullets: list[Bullet] = Field(min_length=1)


class SkillItem(CamelModel):
    name: str
    status: Verification = "confirmed"


class SkillGroup(CamelModel):
    id: str
    label: str
    items: list[SkillItem]


class Link(CamelModel):
    label: str
    url: Url


class Media(CamelModel):
    kind: Literal["image", "video"]
    src: str
    alt: str


class Project(CamelModel):
    id: str
    name: str
    tagline: str
    role_id: str | None = None
    problem: str | None = None
    built: list[str] = []
    outcomes: list[str] = []
    stack: list[str] = []
    links: list[Link] = []
    media: list[Media] = []


class Claim(CamelModel):
    id: str
    text: str
    status: Verification = "confirmed"


class Summary(CamelModel):
    text: str
    claims: list[Claim]  # rewrites are checked against these


class Education(CamelModel):
    id: str
    text: str
    dates: str


class Profile(CamelModel):
    name: str
    location: str
    phone: str
    email: Email
    links: list[Link]
    summary: Summary
    skills: list[SkillGroup]
    roles: list[Role] = Field(min_length=1)
    education: list[Education]
    certifications: list[str] = []
    projects: list[Project] = []


def parse_profile(data: Any) -> Profile:
    return Profile.model_validate(data)


def index_bullets(profile: Profile) -> dict[str, tuple[Role, Bullet]]:
    """All facts by id, for lookups by the tailor and the truth check."""
    index: dict[str, tuple[Role, Bullet]] = {}
    for role in profile.roles:
        for bullet in role.bullets:
            if bullet.id in index:
                raise ValueError(f"Duplicate bullet id: {bullet.id}")
            index[bullet.id] = (role, bullet)
    return index
