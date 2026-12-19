"""What the model returns. It never writes free-form CV text.

Every bullet points at a profile bullet id, every skill must already be in the profile,
and the summary lists which profile claims it relies on. The truth check enforces this.
"""

from pydantic import Field

from app.schema_base import CamelModel


class Posting(CamelModel):
    title: str
    company: str
    must_haves: list[str] = Field(description="Hard requirements from the posting, short phrases")
    nice_to_haves: list[str]
    keywords: list[str] = Field(
        description="Technologies, tools and domain terms the posting uses, as written"
    )


class PlanSummary(CamelModel):
    text: str = Field(description="Rewritten professional summary, 3 to 4 sentences")
    used_claim_ids: list[str]


class PlanSkills(CamelModel):
    group_id: str
    items: list[str] = Field(description="Subset of that group's profile skills, most relevant first")


class PlanBullet(CamelModel):
    bullet_id: str
    text: str = Field(description="The bullet, reworded only if it helps match the posting")


class PlanRole(CamelModel):
    role_id: str
    bullets: list[PlanBullet]


class Gap(CamelModel):
    requirement: str
    note: str = Field(description="Why the profile does not show this, and what JP could say honestly")


class CoverNote(CamelModel):
    subject: str
    body: str = Field(description="Short application email, under 180 words, first person")


class TailorPlan(CamelModel):
    posting: Posting
    summary: PlanSummary
    skills: list[PlanSkills]
    roles: list[PlanRole]
    gaps: list[Gap]
    cover_note: CoverNote
