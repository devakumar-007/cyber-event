from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from app.core.rate_limit import rate_limit
from app.core.security import get_current_user
from app.models.user import User
from app.services.ai_assistant import get_assistant_reply

router = APIRouter(prefix="/api/assistant", tags=["AI Safety Assistant"])


class AssistantChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(..., min_length=2, max_length=2000)


@router.post("/chat", dependencies=[Depends(rate_limit("ai_chat", 20, 60))])
def chat_with_assistant(
    payload: AssistantChatRequest,
    _current_user: User = Depends(get_current_user),
) -> dict:
    return get_assistant_reply(payload.message.strip())
