from typing import List
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session
from app.deps import get_db, require_admin
from app.models import Agent, AuditLog, User
from app.routers.agents import _to_agent_out
from app.schemas import AgentOut, AgentStatusUpdate, AuditLogOut

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.get("/agents", response_model=List[AgentOut])
def list_all_agents(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    agents = db.query(Agent).order_by(Agent.created_at.desc()).all()
    return [_to_agent_out(a) for a in agents]


@router.patch("/agents/{agent_id}/status", response_model=AgentOut)
def update_agent_status(
    agent_id: int,
    payload: AgentStatusUpdate,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    agent.status = payload.status
    db.add(
        AuditLog(
            actor_id=admin_user.id,
            agent_id=agent.id,
            action=f"status_{payload.status}",
        )
    )
    db.commit()
    db.refresh(agent)
    return _to_agent_out(agent)


@router.delete("/agents/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_agent(
    agent_id: int,
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    db.add(AuditLog(actor_id=admin_user.id, agent_id=agent.id, action="agent_deleted"))
    db.delete(agent)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/audit-logs", response_model=List[AuditLogOut])
def list_audit_logs(
    admin_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(50).all()