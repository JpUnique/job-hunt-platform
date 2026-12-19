"""Deterministic guardrail run on every model output.

Anything that adds a fact the profile does not hold is reverted to the original wording or
removed, and reported. Use of unconfirmed facts is allowed but reported as a warning.

This package must never import model code: model output is untrusted input here.
"""

from typing import Literal

from app.profile.schema import Profile, index_bullets
from app.schema_base import CamelModel
from app.tailor.plan import PlanSummary, TailorPlan
from app.truth.matching import mentions, norm, numbers_in

Severity = Literal["violation", "warning"]


class Finding(CamelModel):
    severity: Severity
    where: str  # e.g. "bullet ea-refunds", "skills", "summary", "cover note"
    message: str


class CheckedPlan(CamelModel):
    plan: TailorPlan  # with every violation reverted or removed
    findings: list[Finding]


def _corpus(p: Profile) -> str:
    """Everything the profile states, as one searchable text."""
    return "\n".join(
        [
            p.summary.text,
            *(c.text for c in p.summary.claims),
            *(i.name for g in p.skills for i in g.items),
            *(
                s
                for r in p.roles
                for s in [r.title, r.company, *(x for b in r.bullets for x in [b.text, *b.skills])]
            ),
            *(f"{e.text} {e.dates}" for e in p.education),
            *p.certifications,
            *(s for x in p.projects for s in [x.name, x.tagline, *x.built, *x.outcomes, *x.stack]),
        ]
    )


def _foreign_terms(plan: TailorPlan, corpus: str) -> list[str]:
    """Posting terms the profile never mentions: a rewrite must not introduce them."""
    posting = plan.posting
    terms = (t.strip() for t in [*posting.keywords, *posting.must_haves, *posting.nice_to_haves])
    return list(dict.fromkeys(t for t in terms if len(t) > 1 and not mentions(corpus, t)))


def check_plan(profile: Profile, source: TailorPlan) -> CheckedPlan:
    findings: list[Finding] = []
    plan = source.model_copy(deep=True)
    corpus = _corpus(profile)
    foreign = _foreign_terms(plan, corpus)

    def violation(where: str, message: str) -> None:
        findings.append(Finding(severity="violation", where=where, message=message))

    def warning(where: str, message: str) -> None:
        findings.append(Finding(severity="warning", where=where, message=message))

    _check_roles(profile, plan, foreign, violation, warning)
    _check_skills(profile, plan, violation, warning)
    _check_summary(profile, plan, corpus, foreign, violation, warning)
    _check_cover_note(plan, corpus, foreign, violation)
    return CheckedPlan(plan=plan, findings=findings)


def _check_roles(profile, plan, foreign, violation, warning) -> None:
    bullets = index_bullets(profile)
    known_roles = {r.id for r in profile.roles}
    for role in plan.roles:
        if role.role_id not in known_roles:
            violation(f"role {role.role_id}", "Role is not in the profile; removed.")
    plan.roles = [r for r in plan.roles if r.role_id in known_roles]

    seen: set[str] = set()
    for role in plan.roles:
        kept = []
        for planned in role.bullets:
            where = f"bullet {planned.bullet_id}"
            src = bullets.get(planned.bullet_id)
            if not src or src[0].id != role.role_id:
                violation(where, "Bullet is not in this role in the profile; removed.")
                continue
            if planned.bullet_id in seen:
                violation(where, "Bullet used twice; duplicate removed.")
                continue
            seen.add(planned.bullet_id)
            bullet = src[1]

            original_numbers = numbers_in(bullet.text)
            problems = [
                f'adds the number "{n}"' for n in numbers_in(planned.text) if n not in original_numbers
            ]
            problems += [
                f'drops the metric "{m}"'
                for m in bullet.metrics
                if not mentions(planned.text, m) and m not in planned.text
            ]
            evidence = f"{bullet.text} {' '.join(bullet.skills)}"
            problems += [
                f'claims "{t}", which this bullet does not show'
                for t in foreign
                if mentions(planned.text, t) and not mentions(evidence, t)
            ]

            if problems:
                violation(where, f"Rewrite {'; '.join(problems)}. Kept the original wording.")
                planned.text = bullet.text
            if bullet.status == "unconfirmed":
                warning(where, "Uses a bullet JP has not confirmed yet.")
            kept.append(planned)
        role.bullets = kept


def _check_skills(profile, plan, violation, warning) -> None:
    """Only names already in that profile group."""
    groups = []
    for planned in plan.skills:
        group = next((g for g in profile.skills if g.id == planned.group_id), None)
        if not group:
            violation("skills", f'Skill group "{planned.group_id}" is not in the profile; removed.')
            continue
        items = []
        for name in planned.items:
            item = next((i for i in group.items if norm(i.name) == norm(name)), None)
            if not item:
                violation("skills", f'"{name}" is not a {group.label} skill in the profile; removed.')
                continue
            if item.status == "unconfirmed":
                warning("skills", f'"{item.name}" is listed but not yet confirmed by JP.')
            items.append(name)
        planned.items = items
        if items:
            groups.append(planned)
    plan.skills = groups


def _check_summary(profile, plan, corpus, foreign, violation, warning) -> None:
    allowed = numbers_in(corpus)
    problems = [f'adds the number "{n}"' for n in numbers_in(plan.summary.text) if n not in allowed]
    problems += [
        f'claims "{t}", which the profile does not show' for t in foreign if mentions(plan.summary.text, t)
    ]
    if problems:
        violation("summary", f"Rewrite {'; '.join(problems)}. Kept the original summary.")
        plan.summary = PlanSummary(
            text=profile.summary.text, used_claim_ids=[c.id for c in profile.summary.claims]
        )
    for claim_id in plan.summary.used_claim_ids:
        claim = next((c for c in profile.summary.claims if c.id == claim_id), None)
        if claim and claim.status == "unconfirmed":
            warning("summary", f'Relies on "{claim.text}", not yet confirmed by JP.')


def _check_cover_note(plan, corpus, foreign, violation) -> None:
    """Same rules as the summary, but the company and title may appear."""
    company_and_title = [s for s in [plan.posting.company, plan.posting.title] if s]
    allowed = numbers_in(corpus)
    problems = [f'the number "{n}"' for n in numbers_in(plan.cover_note.body) if n not in allowed]
    problems += [
        f'"{t}"'
        for t in foreign
        if not any(mentions(c, t) for c in company_and_title) and mentions(plan.cover_note.body, t)
    ]
    if problems:
        violation(
            "cover note",
            f"Mentions {', '.join(problems)}, not backed by the profile. Edit these out before sending.",
        )
