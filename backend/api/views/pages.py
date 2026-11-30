import logging

from django.db import models, transaction
from django.utils.text import slugify
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import AISessionLog, Portfolio, PortfolioPage, PortfolioSection, PortfolioVersion
from ..serializers import (
    AISessionLogSerializer,
    PortfolioPageSerializer,
    PortfolioSectionSerializer,
    PortfolioSerializer,
)
from ..services.plans import PLAN_ENTITLEMENTS, check_portfolio_quota, get_user_plan_config
from ..services.tracking import record_activity
from .utils import (
    DEFAULT_WORKSPACE_SECTIONS_MAP,
    _unique_portfolio_slug,
    ensure_user_workspace,
    get_or_create_user_portfolio,
    seed_default_sections,
    validate_section_content,
)

logger = logging.getLogger(__name__)


CAREER_TRACK_SEEDS = {
    'software_developer': {
        'headline': 'Software Engineer & Systems Builder',
        'bio': 'Software engineer focused on reliable backend services, clean architecture, and responsive web applications.',
        'skills': [{'name': 'TypeScript', 'level': 88}, {'name': 'Python', 'level': 90}, {'name': 'React', 'level': 86}, {'name': 'PostgreSQL', 'level': 82}],
    },
    'fullstack_developer': {
        'headline': 'Full-Stack Developer | React & Django',
        'bio': 'Full-stack engineer bridging polished frontend interfaces with scalable REST APIs and cloud deployments.',
        'skills': [{'name': 'React', 'level': 90}, {'name': 'Django REST', 'level': 88}, {'name': 'Tailwind CSS', 'level': 85}, {'name': 'Docker', 'level': 78}],
    },
    'data_engineer': {
        'headline': 'Data Engineer | ETL, Warehousing & Streaming',
        'bio': 'Data engineer designing fault-tolerant ingestion pipelines, dimensional data models, and analytics infrastructure.',
        'skills': [{'name': 'Python', 'level': 92}, {'name': 'SQL', 'level': 92}, {'name': 'Apache Spark', 'level': 84}, {'name': 'Airflow', 'level': 80}],
    },
    'ai_ml_developer': {
        'headline': 'AI / ML Engineer | Applied LLMs & Computer Vision',
        'bio': 'Machine learning engineer building retrieval-augmented workflows, evaluation harnesses, and production inference APIs.',
        'skills': [{'name': 'Python', 'level': 92}, {'name': 'PyTorch', 'level': 86}, {'name': 'LLMs & RAG', 'level': 88}, {'name': 'FastAPI', 'level': 82}],
    },
    'designer': {
        'headline': 'Product & UI/UX Designer',
        'bio': 'Product designer crafting accessible design systems, interaction prototypes, and human-centered digital products.',
        'skills': [{'name': 'Figma', 'level': 94}, {'name': 'Design Systems', 'level': 90}, {'name': 'Prototyping', 'level': 88}, {'name': 'User Research', 'level': 82}],
    },
    'engineering_student': {
        'headline': 'B.E. / B.Tech Engineering Student & Builder',
        'bio': 'Undergraduate engineering student passionate about hands-on software projects, hackathons, and core computer science fundamentals.',
        'skills': [{'name': 'C++ / Java', 'level': 85}, {'name': 'Python', 'level': 84}, {'name': 'Data Structures', 'level': 82}, {'name': 'Git & Linux', 'level': 80}],
    },
    'arts_science_student': {
        'headline': 'Arts & Science Undergraduate | Research & Creative Portfolio',
        'bio': 'Undergraduate scholar combining analytical research, clear writing, interdisciplinary projects, and campus leadership.',
        'skills': [{'name': 'Research & Analysis', 'level': 88}, {'name': 'Technical Writing', 'level': 86}, {'name': 'Data Literacy', 'level': 80}, {'name': 'Public Speaking', 'level': 84}],
    },
}


def _parse_bool(val, default=False):
    if isinstance(val, bool):
        return val
    if isinstance(val, str):
        return val.strip().lower() in ('1', 'true', 'yes', 'on')
    return bool(val) if val is not None else default


class PortfolioListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        # Ensure at least one workspace portfolio exists
        get_or_create_user_portfolio(request)
        portfolios = (
            Portfolio.objects.filter(owner=request.user)
            .prefetch_related('portfoliopage_set__sections')
            .order_by('-is_active', '-updated_at', '-id')
        )
        recent_logs = AISessionLog.objects.filter(user=request.user)[:10]
        total_ai_actions = AISessionLog.objects.filter(user=request.user).count()
        published_count = sum(1 for p in portfolios if p.is_published)
        return Response({
            'portfolios': PortfolioSerializer(portfolios, many=True).data,
            'usage': {
                'total_portfolios': len(portfolios),
                'published_portfolios': published_count,
                'total_ai_actions': total_ai_actions,
                'recent_ai_logs': AISessionLogSerializer(recent_logs, many=True).data,
            },
        })

    def post(self, request):
        existing_count = Portfolio.objects.filter(owner=request.user).count()
        allowed, quota_err = check_portfolio_quota(request.user, existing_count)
        if not allowed:
            return Response({'error': quota_err}, status=status.HTTP_403_FORBIDDEN)

        title = (request.data.get('title') or '').strip() or 'Untitled Portfolio'
        career_track = (request.data.get('career_track') or 'software_developer').strip()
        global_theme = (request.data.get('global_theme') or 'modern_glass').strip()
        frontpage_template = (request.data.get('frontpage_template') or 'template1').strip()
        global_font = (request.data.get('global_font') or 'font-inter').strip()
        owner_name = (request.data.get('owner_name') or request.user.first_name or request.user.username.split('@')[0]).strip()

        slug = _unique_portfolio_slug(request.user, request.data.get('slug') or title)

        with transaction.atomic():
            Portfolio.objects.filter(owner=request.user, is_active=True).update(is_active=False)
            portfolio = Portfolio.objects.create(
                owner=request.user,
                title=title,
                slug=slug,
                owner_name=owner_name,
                career_track=career_track,
                global_theme=global_theme,
                global_font=global_font,
                frontpage_template=frontpage_template,
                is_active=True,
                is_published=False,
            )
            home_page = PortfolioPage.objects.create(portfolio=portfolio, name='Home', slug='home', order=0)
            seed_default_sections(home_page, owner_name=owner_name, owner_email=request.user.email)

            track_seed = CAREER_TRACK_SEEDS.get(career_track)
            profile = getattr(request.user, 'profile', None)
            saved_cp = (profile.career_profile or {}) if profile else {}
            saved_role = (profile.target_role or '').strip() if profile else ''
            if track_seed or saved_role or saved_cp:
                hero = home_page.sections.filter(section_type='hero').first()
                if hero:
                    hero.content_data = {
                        **hero.content_data,
                        'subheading': saved_role or (track_seed['headline'] if track_seed else hero.content_data.get('subheading', '')),
                    }
                    hero.save()
                about = home_page.sections.filter(section_type='about').first()
                if about:
                    about_bio = (saved_cp.get('bio') or '').strip() or (track_seed['bio'] if track_seed else about.content_data.get('bio', ''))
                    if about_bio:
                        about.content_data = {**about.content_data, 'bio': about_bio}
                        about.save()
                skills = home_page.sections.filter(section_type='skills').first()
                if skills:
                    custom_skills = saved_cp.get('skills') or []
                    skill_items = (
                        [{'name': s, 'level': 82} for s in custom_skills if isinstance(s, str) and s.strip()]
                        if custom_skills
                        else (track_seed['skills'] if track_seed else skills.content_data.get('items', []))
                    )
                    skills.content_data = {**skills.content_data, 'items': skill_items}
                    skills.save()

        record_activity(
            request.user,
            'portfolio_created',
            metadata={'portfolio_id': portfolio.id, 'career_track': career_track, 'template': frontpage_template},
        )
        record_activity(
            request.user,
            'template_selected',
            metadata={'portfolio_id': portfolio.id, 'template': frontpage_template, 'career_track': career_track},
            touch_active=False,
        )
        return Response(PortfolioSerializer(portfolio).data, status=status.HTTP_201_CREATED)


class PortfolioDetailAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(PortfolioSerializer(portfolio).data)

    def patch(self, request, pk):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)

        was_published = portfolio.is_published
        prev_template = portfolio.frontpage_template

        data = request.data
        if 'title' in data and str(data['title']).strip():
            portfolio.title = str(data['title']).strip()[:200]
        if 'owner_name' in data and str(data['owner_name']).strip():
            portfolio.owner_name = str(data['owner_name']).strip()[:100]
        if 'career_track' in data:
            portfolio.career_track = str(data['career_track'])[:60]
        if 'global_theme' in data:
            portfolio.global_theme = str(data['global_theme'])[:50]
        if 'global_font' in data:
            portfolio.global_font = str(data['global_font'])[:50]
        if 'frontpage_template' in data:
            portfolio.frontpage_template = str(data['frontpage_template'])[:50]
        if 'seo_title' in data:
            portfolio.seo_title = str(data['seo_title'])[:120]
        if 'seo_description' in data:
            portfolio.seo_description = str(data['seo_description'])[:300]
        if 'is_published' in data:
            portfolio.is_published = _parse_bool(data['is_published'])
        if 'slug' in data and str(data['slug']).strip():
            new_slug = slugify(str(data['slug']).strip())[:120]
            if new_slug and not Portfolio.objects.filter(owner=request.user, slug=new_slug).exclude(pk=portfolio.pk).exists():
                portfolio.slug = new_slug
        if data.get('is_active'):
            Portfolio.objects.filter(owner=request.user).exclude(pk=portfolio.pk).update(is_active=False)
            portfolio.is_active = True

        portfolio.save()

        record_activity(request.user, 'portfolio_updated', metadata={'portfolio_id': portfolio.id})
        if portfolio.frontpage_template != prev_template:
            record_activity(
                request.user,
                'template_selected',
                metadata={'portfolio_id': portfolio.id, 'template': portfolio.frontpage_template},
                touch_active=False,
            )
        if 'is_published' in data and portfolio.is_published != was_published:
            record_activity(
                request.user,
                'portfolio_published' if portfolio.is_published else 'portfolio_unpublished',
                metadata={'portfolio_id': portfolio.id},
                touch_active=False,
            )

        return Response(PortfolioSerializer(portfolio).data)

    def delete(self, request, pk):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)
        remaining = Portfolio.objects.filter(owner=request.user).exclude(pk=pk).count()
        if remaining == 0:
            return Response({'error': 'You must keep at least one portfolio.'}, status=status.HTTP_400_BAD_REQUEST)
        was_active = portfolio.is_active
        portfolio.delete()
        if was_active:
            next_p = Portfolio.objects.filter(owner=request.user).order_by('-updated_at', '-id').first()
            if next_p:
                next_p.is_active = True
                next_p.save(update_fields=['is_active'])
        record_activity(request.user, 'portfolio_deleted', metadata={'portfolio_id': pk})
        return Response(status=status.HTTP_204_NO_CONTENT)


def _build_portfolio_snapshot(portfolio):
    pages_payload = []
    pages = (
        PortfolioPage.objects.filter(portfolio=portfolio)
        .prefetch_related('sections')
        .order_by('order', 'id')
    )
    for page in pages:
        pages_payload.append({
            'name': page.name,
            'slug': page.slug,
            'order': page.order,
            'theme_accent': page.theme_accent,
            'sections': [
                {
                    'section_type': s.section_type,
                    'order': s.order,
                    'content_data': dict(s.content_data) if isinstance(s.content_data, dict) else {},
                }
                for s in page.sections.all().order_by('order', 'id')
            ],
        })
    return {
        'title': portfolio.title,
        'global_theme': portfolio.global_theme,
        'global_font': portfolio.global_font,
        'global_bg_image': portfolio.global_bg_image,
        'frontpage_template': portfolio.frontpage_template,
        'theme_config': dict(portfolio.theme_config or {}),
        'seo_title': portfolio.seo_title,
        'seo_description': portfolio.seo_description,
        'pages': pages_payload,
    }


class PortfolioDuplicateAPIView(APIView):
    """Atomically clone an existing portfolio along with all its pages and sections."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        source = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not source:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)

        existing_count = Portfolio.objects.filter(owner=request.user).count()
        allowed, quota_err = check_portfolio_quota(request.user, existing_count)
        if not allowed:
            return Response({'error': quota_err}, status=status.HTTP_403_FORBIDDEN)

        copy_title = f"{source.title} (Copy)"[:200]
        copy_slug = _unique_portfolio_slug(request.user, f"{source.slug or source.title}-copy")

        with transaction.atomic():
            clone = Portfolio.objects.create(
                owner=request.user,
                title=copy_title,
                slug=copy_slug,
                owner_name=source.owner_name,
                career_track=source.career_track,
                global_theme=source.global_theme,
                global_bg_image=source.global_bg_image,
                global_font=source.global_font,
                frontpage_template=source.frontpage_template,
                theme_config=dict(source.theme_config or {}),
                seo_title=source.seo_title,
                seo_description=source.seo_description,
                is_active=False,
                is_published=False,
            )
            source_pages = (
                PortfolioPage.objects.filter(portfolio=source)
                .prefetch_related('sections')
                .order_by('order', 'id')
            )
            for page in source_pages:
                new_page = PortfolioPage.objects.create(
                    portfolio=clone,
                    name=page.name,
                    slug=page.slug,
                    order=page.order,
                    theme_accent=page.theme_accent,
                )
                for sec in page.sections.all().order_by('order', 'id'):
                    PortfolioSection.objects.create(
                        page=new_page,
                        section_type=sec.section_type,
                        order=sec.order,
                        content_data=dict(sec.content_data) if isinstance(sec.content_data, dict) else {},
                    )

        record_activity(
            request.user,
            'portfolio_created',
            metadata={'portfolio_id': clone.id, 'action': 'portfolio_duplicated'},
        )
        return Response(PortfolioSerializer(clone).data, status=status.HTTP_201_CREATED)


class PortfolioVersionListCreateAPIView(APIView):
    """List or save named portfolio version snapshots for recovery."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)
        versions = portfolio.versions.all()[:25]
        return Response({
            'versions': [
                {
                    'id': v.id,
                    'label': v.label,
                    'pages_count': len((v.snapshot or {}).get('pages') or []),
                    'created_at': v.created_at.isoformat() if v.created_at else None,
                }
                for v in versions
            ]
        })

    def post(self, request, pk):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)

        label = (request.data.get('label') or '').strip()[:120] or 'Manual Snapshot'
        _, plan_cfg = get_user_plan_config(request.user)
        max_versions = plan_cfg.get('max_versions_per_portfolio', 10)

        snapshot = _build_portfolio_snapshot(portfolio)
        version = PortfolioVersion.objects.create(
            portfolio=portfolio,
            created_by=request.user,
            label=label,
            snapshot=snapshot,
        )
        excess_ids = list(
            portfolio.versions.order_by('-created_at', '-id').values_list('id', flat=True)[max_versions:]
        )
        if excess_ids:
            PortfolioVersion.objects.filter(id__in=excess_ids).delete()

        return Response({
            'success': True,
            'version': {
                'id': version.id,
                'label': version.label,
                'pages_count': len(snapshot.get('pages') or []),
                'created_at': version.created_at.isoformat() if version.created_at else None,
            },
        }, status=status.HTTP_201_CREATED)


class PortfolioVersionRestoreAPIView(APIView):
    """Restore a portfolio's pages, sections, and theme settings from a snapshot."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk, version_id):
        portfolio = Portfolio.objects.filter(pk=pk, owner=request.user).first()
        if not portfolio:
            return Response({'error': 'Portfolio not found.'}, status=status.HTTP_404_NOT_FOUND)

        version = PortfolioVersion.objects.filter(pk=version_id, portfolio=portfolio).first()
        if not version:
            return Response({'error': 'Version snapshot not found.'}, status=status.HTTP_404_NOT_FOUND)

        snap = version.snapshot or {}
        pages_data = snap.get('pages') or []
        if not isinstance(pages_data, list) or not pages_data:
            return Response({'error': 'Snapshot contains no valid page data.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            if snap.get('title'):
                portfolio.title = str(snap['title'])[:200]
            if snap.get('global_theme'):
                portfolio.global_theme = str(snap['global_theme'])[:50]
            if snap.get('global_font'):
                portfolio.global_font = str(snap['global_font'])[:50]
            portfolio.global_bg_image = snap.get('global_bg_image')
            if snap.get('frontpage_template'):
                portfolio.frontpage_template = str(snap['frontpage_template'])[:50]
            if isinstance(snap.get('theme_config'), dict):
                portfolio.theme_config = snap['theme_config']
            portfolio.seo_title = str(snap.get('seo_title') or '')[:120]
            portfolio.seo_description = str(snap.get('seo_description') or '')[:300]
            portfolio.save()

            PortfolioPage.objects.filter(portfolio=portfolio).delete()
            for idx, page_item in enumerate(pages_data):
                new_page = PortfolioPage.objects.create(
                    portfolio=portfolio,
                    name=str(page_item.get('name') or f'Page {idx + 1}')[:100],
                    slug=slugify(str(page_item.get('slug') or page_item.get('name') or f'page-{idx + 1}'))[:90] or f'page-{idx + 1}',
                    order=int(page_item.get('order', idx)),
                    theme_accent=str(page_item.get('theme_accent') or 'dark')[:50],
                )
                for s_idx, sec_item in enumerate(page_item.get('sections') or []):
                    stype = str(sec_item.get('section_type') or '').strip()
                    if not stype:
                        continue
                    PortfolioSection.objects.create(
                        page=new_page,
                        section_type=stype[:50],
                        order=int(sec_item.get('order', s_idx)),
                        content_data=dict(sec_item.get('content_data') or {}),
                    )

        record_activity(
            request.user,
            'portfolio_updated',
            metadata={'portfolio_id': portfolio.id, 'action': 'version_restored'},
        )
        return Response({'success': True, 'portfolio': PortfolioSerializer(portfolio).data})


class PlanEntitlementsAPIView(APIView):
    """Expose documented plan feature entitlements and limits."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = []

    def get(self, request):
        return Response({
            'plans': list(PLAN_ENTITLEMENTS.values()),
            'billing_note': 'Online checkout and finalized INR/USD pricing open in a future release.',
        })


class PageListAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = []

    def get(self, request):
        ensure_user_workspace(request)
        portfolio = get_or_create_user_portfolio(request)
        pages = (
            PortfolioPage.objects.filter(portfolio=portfolio)
            .prefetch_related('sections')
            .order_by('order', 'id')
        )
        data = PortfolioPageSerializer(pages, many=True).data
        return Response(data)

    def post(self, request):
        portfolio = get_or_create_user_portfolio(request)
        name = (request.data.get('name') or '').strip()
        if not name:
            return Response({'error': 'Page name is required.'}, status=status.HTTP_400_BAD_REQUEST)

        base_slug = slugify(name)[:90] or 'page'
        slug = base_slug
        suffix = 1
        while PortfolioPage.objects.filter(portfolio=portfolio, slug=slug).exists():
            slug = f"{base_slug}-{suffix}"
            suffix += 1

        max_order = PortfolioPage.objects.filter(portfolio=portfolio).aggregate(models.Max('order'))['order__max']
        next_order = (max_order + 1) if max_order is not None else 0
        page = PortfolioPage.objects.create(portfolio=portfolio, name=name, slug=slug, order=next_order)

        if _parse_bool(request.data.get('seed_default', True), default=True):
            seed_default_sections(page)

        return Response(PortfolioPageSerializer(page).data, status=status.HTTP_201_CREATED)


class SectionCreateAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = []

    def post(self, request):
        page_id = request.data.get('page_id') or request.data.get('page')
        section_type = (request.data.get('section_type') or '').strip()
        content_data = request.data.get('content_data')

        allowed_types = {choice[0] for choice in PortfolioSection.SECTION_CHOICES}
        if section_type not in allowed_types:
            return Response({'error': 'Invalid section_type.'}, status=status.HTTP_400_BAD_REQUEST)

        if page_id:
            try:
                page = PortfolioPage.objects.filter(pk=int(page_id), portfolio__owner=request.user).first()
            except (TypeError, ValueError):
                return Response({'error': 'Invalid page identifier.'}, status=status.HTTP_400_BAD_REQUEST)
        else:
            page = ensure_user_workspace(request)
        if not page:
            return Response({'error': 'Page not found.'}, status=status.HTTP_404_NOT_FOUND)

        if content_data is None:
            content_data = dict(DEFAULT_WORKSPACE_SECTIONS_MAP.get(section_type, {}))
        errors = validate_section_content(section_type, content_data)
        if errors:
            return Response({'error': ' '.join(errors)}, status=status.HTTP_400_BAD_REQUEST)

        order = request.data.get('order')
        if order is None:
            max_order = page.sections.aggregate(models.Max('order'))['order__max']
            order = (max_order + 1) if max_order is not None else 0

        section = PortfolioSection.objects.create(
            page=page,
            section_type=section_type,
            order=int(order),
            content_data=content_data,
        )
        return Response(PortfolioSectionSerializer(section).data, status=status.HTTP_201_CREATED)


class SectionDetailAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = []

    def patch(self, request, pk):
        try:
            section = PortfolioSection.objects.get(pk=pk, page__portfolio__owner=request.user)
        except PortfolioSection.DoesNotExist:
            return Response({'error': 'Section not found.'}, status=status.HTTP_404_NOT_FOUND)
        new_data = request.data.get('content_data', section.content_data)
        errors = validate_section_content(section.section_type, new_data)
        if errors:
            return Response({'error': ' '.join(errors)}, status=status.HTTP_400_BAD_REQUEST)
        section.content_data = new_data
        section.save()
        return Response({'success': True, 'content_data': section.content_data})

    def delete(self, request, pk):
        try:
            section = PortfolioSection.objects.get(pk=pk, page__portfolio__owner=request.user)
        except PortfolioSection.DoesNotExist:
            return Response({'error': 'Section not found.'}, status=status.HTTP_404_NOT_FOUND)
        section.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SectionReorderAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        page_id = request.data.get('page_id')
        ordered_ids = request.data.get('ordered_ids')
        if not page_id or not isinstance(ordered_ids, list):
            return Response({'error': 'page_id and ordered_ids (list) are required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            page = PortfolioPage.objects.get(pk=page_id, portfolio__owner=request.user)
        except PortfolioPage.DoesNotExist:
            return Response({'error': 'Page not found.'}, status=status.HTTP_404_NOT_FOUND)

        page_sections = page.sections.all()
        expected = {s.id for s in page_sections}
        try:
            incoming = {int(i) for i in ordered_ids}
        except (TypeError, ValueError):
            return Response({'error': 'ordered_ids must contain integer IDs.'}, status=status.HTTP_400_BAD_REQUEST)
        if incoming != expected:
            return Response(
                {'error': 'ordered_ids must list every section on the page exactly once.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            for index, sid in enumerate(ordered_ids):
                PortfolioSection.objects.filter(pk=sid, page=page).update(order=index)
        return Response({'success': True, 'ordered_ids': [int(i) for i in ordered_ids]})


class SectionDuplicateAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            section = PortfolioSection.objects.select_related('page').get(
                pk=pk, page__portfolio__owner=request.user
            )
        except PortfolioSection.DoesNotExist:
            return Response({'error': 'Section not found.'}, status=status.HTTP_404_NOT_FOUND)

        max_order = section.page.sections.aggregate(models.Max('order'))['order__max']
        next_order = (max_order + 1) if max_order is not None else 0
        clone = PortfolioSection.objects.create(
            page=section.page,
            section_type=section.section_type,
            order=next_order,
            content_data=dict(section.content_data) if section.content_data else {},
        )
        return Response({'success': True, 'section': PortfolioSectionSerializer(clone).data})


class PageDetailAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = []

    def patch(self, request, pk):
        try:
            page = PortfolioPage.objects.get(pk=pk, portfolio__owner=request.user)
        except PortfolioPage.DoesNotExist:
            return Response({'error': 'Page not found.'}, status=status.HTTP_404_NOT_FOUND)
        if 'name' in request.data:
            new_name = str(request.data['name']).strip()
            if not new_name:
                return Response({'error': 'Page name cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)
            page.name = new_name[:100]
        if 'order' in request.data:
            try:
                page.order = int(request.data['order'])
            except (TypeError, ValueError):
                return Response({'error': 'order must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)
        if 'theme_accent' in request.data:
            page.theme_accent = str(request.data['theme_accent'])[:50]
        page.save()
        return Response(PortfolioPageSerializer(page).data)

    def delete(self, request, pk):
        try:
            page = PortfolioPage.objects.get(pk=pk, portfolio__owner=request.user)
        except PortfolioPage.DoesNotExist:
            return Response({'error': 'Page not found.'}, status=status.HTTP_404_NOT_FOUND)
        remaining = PortfolioPage.objects.filter(portfolio=page.portfolio).exclude(pk=page.pk).count()
        if remaining == 0:
            return Response({'error': 'You must keep at least one page.'}, status=status.HTTP_400_BAD_REQUEST)
        page.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PortfolioSettingsAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = []

    def _serialize_settings(self, portfolio):
        return {
            'id': portfolio.id,
            'title': portfolio.title,
            'slug': portfolio.slug,
            'careerTrack': portfolio.career_track,
            'globalBg': portfolio.global_bg_image,
            'theme': portfolio.global_theme,
            'globalFont': portfolio.global_font,
            'frontpageTemplate': getattr(portfolio, 'frontpage_template', 'template1') or 'template1',
            'themeConfig': getattr(portfolio, 'theme_config', None) or {},
            'isPublished': portfolio.is_published,
            'seoTitle': portfolio.seo_title,
            'seoDescription': portfolio.seo_description,
            'publishedUrl': portfolio.published_url,
        }

    def get(self, request):
        portfolio = get_or_create_user_portfolio(request)
        return Response(self._serialize_settings(portfolio), status=status.HTTP_200_OK)

    def patch(self, request):
        portfolio = get_or_create_user_portfolio(request)
        was_published = portfolio.is_published
        prev_template = getattr(portfolio, 'frontpage_template', 'template1')
        data = request.data
        if 'globalBg' in data:
            portfolio.global_bg_image = data['globalBg']
        if 'theme' in data:
            portfolio.global_theme = str(data['theme'])[:50]
        if 'globalFont' in data:
            portfolio.global_font = str(data['globalFont'])[:50]
        if 'frontpageTemplate' in data:
            portfolio.frontpage_template = str(data['frontpageTemplate'])[:50]
        if 'themeConfig' in data and isinstance(data['themeConfig'], dict):
            allowed_keys = {'baseFontSize', 'accentColor', 'buttonStyle', 'sectionSpacing'}
            clean_cfg = dict(portfolio.theme_config or {})
            for k, v in data['themeConfig'].items():
                if k in allowed_keys:
                    clean_cfg[k] = v
            portfolio.theme_config = clean_cfg
        if 'isPublished' in data:
            portfolio.is_published = _parse_bool(data['isPublished'])
        if 'seoTitle' in data:
            portfolio.seo_title = str(data['seoTitle'])[:120]
        if 'seoDescription' in data:
            portfolio.seo_description = str(data['seoDescription'])[:300]
        if 'careerTrack' in data:
            portfolio.career_track = str(data['careerTrack'])[:60]
        if 'title' in data and str(data['title']).strip():
            portfolio.title = str(data['title']).strip()[:200]
        portfolio.save()

        record_activity(request.user, 'portfolio_updated', metadata={'portfolio_id': portfolio.id})
        if portfolio.frontpage_template != prev_template:
            record_activity(
                request.user,
                'template_selected',
                metadata={'portfolio_id': portfolio.id, 'template': portfolio.frontpage_template},
                touch_active=False,
            )
        if 'isPublished' in data and portfolio.is_published != was_published:
            record_activity(
                request.user,
                'portfolio_published' if portfolio.is_published else 'portfolio_unpublished',
                metadata={'portfolio_id': portfolio.id},
                touch_active=False,
            )
        return Response({'success': True, **self._serialize_settings(portfolio)}, status=status.HTTP_200_OK)
