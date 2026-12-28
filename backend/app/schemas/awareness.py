from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class AwarenessContentBase(BaseModel):
    """Shared fields for awareness guide creation and updates."""

    title: str = Field(..., min_length=3, max_length=180)
    category: str = Field(..., min_length=2, max_length=100)
    description: str = Field(..., min_length=10, max_length=500)
    content: str = Field(..., min_length=20)
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("title", "category", "description", "content")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class AwarenessContentCreate(AwarenessContentBase):
    """Admin request schema for creating an awareness guide."""


class AwarenessContentUpdate(BaseModel):
    """Admin request schema for updating an awareness guide."""

    title: str | None = Field(default=None, min_length=3, max_length=180)
    category: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, min_length=10, max_length=500)
    content: str | None = Field(default=None, min_length=20)
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("title", "category", "description", "content")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class AwarenessContentResponse(BaseModel):
    """Public response schema for an awareness guide."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    description: str
    content: str
    image_url: str | None = None
    created_at: datetime
    updated_at: datetime


class AwarenessPageResponse(BaseModel):
    """Paginated response wrapper for awareness guides."""

    items: list[AwarenessContentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
