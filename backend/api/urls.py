from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView

from accounts.views import CookieTokenRefreshView, ProfileView

from .views import (
    AIAssistantActionAPIView,
    AICopilotAPIView,
    AIGithubIngestAPIView,
    AISectionRefinementView,
    AISEOAnalyticsAPIView,
    AISessionLogListAPIView,
    AITemplateGeneratorView,
    AdminAIUsageAPIView,
    AdminAuditLogListAPIView,
    AdminFeatureAnalyticsAPIView,
    AdminOverviewAPIView,
    AdminSystemHealthAPIView,
    AdminUserDetailAPIView,
    AdminUserListAPIView,
    AdminUsersExportCSVView,
    ContactMessageView,
    DeploymentView,
    PageDetailAPIView,
    PageListAPIView,
    PlanEntitlementsAPIView,
    PortfolioDetailAPIView,
    PortfolioDuplicateAPIView,
    PortfolioListCreateView,
    PortfolioReviewAPIView,
    PortfolioSettingsAPIView,
    PortfolioVersionListCreateAPIView,
    PortfolioVersionRestoreAPIView,
    PublicPortfolioAPIView,
    ResumeUploadAPIView,
    SectionCreateAPIView,
    SectionDetailAPIView,
    SectionDuplicateAPIView,
    SectionReorderAPIView,
    SessionHeartbeatView,
    TrackClientActivityView,
    generate_custom_image,
    send_workspace_key_view,
    serve_media,
)
from .views.social_auth import SocialLoginView

urlpatterns = [
    # Authentication & JWT Tokens
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='token_refresh'),
    path('auth/social/', SocialLoginView.as_view(), name='social_login'),
    path('user/profile/', ProfileView.as_view(), name='user-profile'),

    # Multi-Portfolio Dashboard CRUD, Duplicate & Version Snapshots
    path('portfolios/', PortfolioListCreateView.as_view(), name='portfolio-list'),
    path('portfolios/<int:pk>/', PortfolioDetailAPIView.as_view(), name='portfolio-detail'),
    path('portfolios/<int:pk>/duplicate/', PortfolioDuplicateAPIView.as_view(), name='portfolio-duplicate'),
    path('portfolios/<int:pk>/versions/', PortfolioVersionListCreateAPIView.as_view(), name='portfolio-versions'),
    path('portfolios/<int:pk>/versions/<int:version_id>/restore/', PortfolioVersionRestoreAPIView.as_view(), name='portfolio-version-restore'),
    path('plans/', PlanEntitlementsAPIView.as_view(), name='plan-entitlements'),

    # Pages & Sections CRUD
    path('pages/', PageListAPIView.as_view(), name='page-list'),
    path('pages/create/', PageListAPIView.as_view(), name='page-create'),
    path('pages/<int:pk>/', PageDetailAPIView.as_view(), name='page-detail'),
    path('public-portfolio/<str:username>/', PublicPortfolioAPIView.as_view(), name='public-portfolio'),
    path('portfolio-settings/', PortfolioSettingsAPIView.as_view(), name='portfolio-settings'),
    path('sections/', SectionCreateAPIView.as_view(), name='section-create'),
    path('sections/<int:pk>/', SectionDetailAPIView.as_view(), name='section-detail'),
    path('sections/<int:pk>/duplicate/', SectionDuplicateAPIView.as_view(), name='section-duplicate'),
    path('sections/reorder/', SectionReorderAPIView.as_view(), name='section-reorder'),

    # Workspace Keys (Authenticated)
    path('send-key/', send_workspace_key_view, name='send_workspace_key'),

    # Resume Upload & Parsing
    path('upload-resume/', ResumeUploadAPIView.as_view(), name='upload-resume'),
    path('parse-resume/', ResumeUploadAPIView.as_view(), name='parse-resume'),

    # AI Studio Tools
    path('ai-refine/', AISectionRefinementView.as_view(), name='ai-refine'),
    path('ai-assistant-action/', AIAssistantActionAPIView.as_view(), name='ai-assistant-action'),
    path('ai-logs/', AISessionLogListAPIView.as_view(), name='ai-logs'),
    path('ai-copilot/', AICopilotAPIView.as_view(), name='ai-copilot'),
    path('ai-github-ingest/', AIGithubIngestAPIView.as_view(), name='ai-github-ingest'),
    path('ai-seo-analytics/', AISEOAnalyticsAPIView.as_view(), name='ai-seo-analytics'),
    path('ai-generate-template/', AITemplateGeneratorView.as_view(), name='ai-generate-template'),
    path('portfolio-review/', PortfolioReviewAPIView.as_view(), name='portfolio-review'),
    path('generate-image/', generate_custom_image, name='generate_custom_image'),

    # Utilities, Contact & Media
    path('contact-message/', ContactMessageView.as_view(), name='contact-message'),
    path('deploy/', DeploymentView.as_view(), name='deploy'),
    path('media/<path:path>', serve_media, name='serve_media'),

    # Activity Tracking (Authenticated)
    path('activity/track/', TrackClientActivityView.as_view(), name='activity-track'),
    path('activity/heartbeat/', SessionHeartbeatView.as_view(), name='activity-heartbeat'),

    # SaaS Admin Console APIs (Strictly Staff / IsAdminUser)
    path('admin/overview/', AdminOverviewAPIView.as_view(), name='admin-overview'),
    path('admin/users/', AdminUserListAPIView.as_view(), name='admin-users-list'),
    path('admin/users/export/', AdminUsersExportCSVView.as_view(), name='admin-users-export'),
    path('admin/users/<int:pk>/', AdminUserDetailAPIView.as_view(), name='admin-user-detail'),
    path('admin/analytics/', AdminFeatureAnalyticsAPIView.as_view(), name='admin-analytics'),
    path('admin/ai-usage/', AdminAIUsageAPIView.as_view(), name='admin-ai-usage'),
    path('admin/system-health/', AdminSystemHealthAPIView.as_view(), name='admin-system-health'),
    path('admin/audit-logs/', AdminAuditLogListAPIView.as_view(), name='admin-audit-logs'),
]
