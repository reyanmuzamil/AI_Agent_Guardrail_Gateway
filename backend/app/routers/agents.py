from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.crypto import decrypt_api_key, encrypt_api_key, mask_api_key
from app.deps import get_current_user, get_db
from app.guardrails import evaluate_text
from app.models import Agent, AuditLog, User
from app.schemas import AgentCreate, AgentOut, EvaluateRequest, EvaluateResponse

router = APIRouter(prefix="/api/v1/agents", tags=["agents"])


def _to_agent_out(agent: Agent) -> AgentOut:
    try:
        plain = decrypt_api_key(agent.api_key_encrypted, agent.owner_id)
        masked = mask_api_key(plain)
    except Exception:
        masked = "DECRYPT_ERROR"

    return AgentOut(
        id=agent.id,
        owner_id=agent.owner_id,
        owner_username=agent.owner.username if agent.owner else None,
        name=agent.name,
        provider=agent.provider,
        rate_limit_tier=agent.rate_limit_tier,
        system_prompt=agent.system_prompt,
        masked_api_key=masked,
        status=agent.status,
        created_at=agent.created_at,
    )


@router.get("", response_model=List[AgentOut])
def list_my_agents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agents = (
        db.query(Agent)
        .filter(Agent.owner_id == current_user.id)
        .order_by(Agent.created_at.desc())
        .all()
    )
    return [_to_agent_out(a) for a in agents]


@router.post("", response_model=AgentOut, status_code=status.HTTP_201_CREATED)
def create_agent(
    payload: AgentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    encrypted = encrypt_api_key(payload.api_key, current_user.id)
    agent = Agent(
        owner_id=current_user.id,
        name=payload.name,
        provider=payload.provider,
        rate_limit_tier=payload.rate_limit_tier,
        system_prompt=payload.system_prompt,
        api_key_encrypted=encrypted,
        status="active",
    )
    db.add(agent)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You already have an agent with this name")
    db.refresh(agent)

    db.add(AuditLog(actor_id=current_user.id, agent_id=agent.id, action="agent_created"))
    db.commit()
    return _to_agent_out(agent)


@router.post("/{agent_id}/evaluate", response_model=EvaluateResponse)
def evaluate_agent(
    agent_id: int,
    payload: EvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    agent = (
        db.query(Agent)
        .filter(Agent.id == agent_id, Agent.owner_id == current_user.id)
        .first()
    )
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    if agent.status == "revoked":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Agent has been revoked by an administrator")

    text_to_scan = payload.test_prompt if payload.test_prompt else agent.system_prompt
    result = evaluate_text(text_to_scan)

    db.add(
        AuditLog(
            actor_id=current_user.id,
            agent_id=agent.id,
            action="evaluate",
            verdict=result["verdict"],
            details={"score": result["score"], "findings_count": len(result["findings"])},
        )
    )
    db.commit()

    return EvaluateResponse(
        agent_id=agent.id,
        verdict=result["verdict"],
        score=result["score"],
        findings=result["findings"],
    )