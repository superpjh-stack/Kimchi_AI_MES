# 꽃순이김치 AI MES — 개발 컨벤션 및 코딩 표준

> 버전: 1.0.0 | 작성일: 2026-04-24 | 대상: 전체 개발팀

---

## 목차

1. [프로젝트 디렉토리 구조](#1-프로젝트-디렉토리-구조)
2. [네이밍 컨벤션](#2-네이밍-컨벤션)
3. [Git 브랜치 전략](#3-git-브랜치-전략)
4. [커밋 메시지 형식](#4-커밋-메시지-형식)
5. [Frontend 코딩 표준](#5-frontend-코딩-표준)
6. [Backend 코딩 표준](#6-backend-코딩-표준)
7. [AI Service 코딩 표준](#7-ai-service-코딩-표준)
8. [API 응답 형식 표준](#8-api-응답-형식-표준)
9. [데이터베이스 컨벤션](#9-데이터베이스-컨벤션)
10. [환경 분리 전략](#10-환경-분리-전략)
11. [코드 품질 도구](#11-코드-품질-도구)
12. [로컬 개발 환경 설정](#12-로컬-개발-환경-설정-windows-기준)
13. [MES 도메인 특화 컨벤션](#13-mes-도메인-특화-컨벤션)

---

## 1. 프로젝트 디렉토리 구조

### 최상위 구조

```
KImchi_AI_MES/
├── frontend/                  # Next.js 14 App Router
├── backend/                   # Node.js + Express.js (Port 4000)
├── ai-service/                # Python FastAPI (Port 8000)
├── database/                  # 마이그레이션 & 시드 파일
├── docs/                      # PDCA 문서
│   ├── 01-plan/
│   ├── 02-design/
│   └── 03-analysis/
├── mockup/                    # HTML 목업 (Phase 3)
├── .github/                   # GitHub Actions CI/CD
├── .env.example               # 환경변수 템플릿
├── .env.development           # 로컬 개발 환경변수 (git ignore)
├── docker-compose.yml         # 전체 스택 (프로덕션용)
├── docker-compose.dev.yml     # DB/캐시만 (로컬 개발용)
├── pnpm-workspace.yaml        # pnpm 모노레포 설정
├── package.json               # 루트 패키지 (워크스페이스 스크립트)
└── CLAUDE.md
```

### Frontend 구조 (Next.js 14 App Router)

```
frontend/
├── public/
│   ├── favicon.ico
│   └── icons/
├── src/
│   ├── app/                           # Next.js App Router
│   │   ├── (auth)/                    # 인증 라우트 그룹
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   ├── (mes)/                     # MES 메인 라우트 그룹
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── incoming/              # 입고검사
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── inventory/             # 재고관리
│   │   │   ├── production/            # 생산관리
│   │   │   ├── quality/               # 품질검사
│   │   │   ├── shipment/              # 출하관리
│   │   │   ├── master/                # 기준정보
│   │   │   ├── reports/               # 보고서
│   │   │   └── layout.tsx             # MES 공통 레이아웃
│   │   ├── api/                       # Next.js API Routes (BFF)
│   │   ├── globals.css
│   │   ├── layout.tsx                 # 루트 레이아웃
│   │   └── page.tsx                   # 루트 (/ → /dashboard 리다이렉트)
│   ├── components/                    # 공통 컴포넌트
│   │   ├── ui/                        # shadcn/ui 기반 기본 컴포넌트
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Dialog.tsx
│   │   │   └── DataTable.tsx
│   │   ├── charts/                    # 차트 컴포넌트
│   │   │   ├── SensorTrendChart.tsx
│   │   │   ├── ProductionGantt.tsx
│   │   │   └── QualityRadarChart.tsx
│   │   ├── domain/                    # 도메인 공통 컴포넌트
│   │   │   ├── LotBadge.tsx
│   │   │   ├── StatusTag.tsx
│   │   │   └── InspectionResultIcon.tsx
│   │   └── layout/                    # 레이아웃 컴포넌트
│   │       ├── Sidebar.tsx
│   │       ├── Header.tsx
│   │       └── PageWrapper.tsx
│   ├── features/                      # 도메인 기능 모듈 (feature-first)
│   │   ├── incoming/                  # 입고검사 모듈
│   │   │   ├── components/
│   │   │   │   ├── IncomingList.tsx
│   │   │   │   └── IncomingForm.tsx
│   │   │   ├── hooks/
│   │   │   │   └── useIncoming.ts
│   │   │   ├── api/
│   │   │   │   └── incoming.api.ts
│   │   │   ├── types/
│   │   │   │   └── incoming.types.ts
│   │   │   └── index.ts
│   │   ├── inventory/
│   │   ├── production/
│   │   ├── quality/
│   │   ├── shipment/
│   │   ├── master/
│   │   ├── reports/
│   │   ├── ai/                        # AI 에이전트 인터페이스
│   │   └── auth/
│   ├── lib/                           # 인프라 레이어
│   │   ├── api-client.ts              # Axios/Fetch 기반 API 클라이언트
│   │   ├── query-client.ts            # TanStack Query 설정
│   │   └── websocket.ts               # WebSocket 클라이언트
│   ├── stores/                        # Zustand 전역 상태
│   │   ├── useAuthStore.ts
│   │   ├── useNotificationStore.ts
│   │   └── useLayoutStore.ts
│   └── types/                         # 공통 타입 정의
│       ├── api.types.ts
│       └── common.types.ts
├── .eslintrc.json
├── .prettierrc
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

### Backend 구조 (Node.js + Express.js)

```
backend/
├── src/
│   ├── api/
│   │   └── v1/                        # API v1 라우터 집계
│   │       ├── index.ts
│   │       ├── auth/                  # 인증 모듈
│   │       │   ├── auth.controller.ts
│   │       │   ├── auth.service.ts
│   │       │   ├── auth.repository.ts
│   │       │   ├── auth.validator.ts
│   │       │   └── auth.routes.ts
│   │       ├── master/                # 기준정보
│   │       ├── incoming/              # 입고검사
│   │       ├── inventory/             # 재고관리
│   │       ├── production/            # 생산관리
│   │       ├── quality/               # 품질검사
│   │       ├── shipment/              # 출하관리
│   │       ├── reports/               # 보고서
│   │       ├── ai/                    # AI 에이전트 프록시
│   │       ├── users/                 # 사용자 관리
│   │       ├── notifications/         # 알림
│   │       └── dashboard/             # 대시보드
│   ├── middlewares/                   # Express 미들웨어
│   │   ├── auth.middleware.ts         # JWT 인증
│   │   ├── rbac.middleware.ts         # 역할 기반 접근 제어
│   │   ├── error.middleware.ts        # 전역 에러 핸들러
│   │   ├── logger.middleware.ts       # 요청/응답 로깅
│   │   └── rateLimit.middleware.ts    # API Rate Limiting
│   ├── services/                      # 인프라 서비스
│   │   ├── aiClient.service.ts        # FastAPI 호출 클라이언트
│   │   ├── mqtt.service.ts            # MQTT 구독/발행
│   │   ├── notification.service.ts    # 알림 발송
│   │   └── websocket.service.ts       # WebSocket 서버
│   ├── domain/                        # 도메인 규칙
│   │   ├── entities/
│   │   │   ├── Lot.ts
│   │   │   └── InspectionResult.ts
│   │   └── rules/
│   │       ├── qualityRules.ts
│   │       └── lotRules.ts
│   ├── config/                        # 설정 파일
│   │   ├── database.ts                # PostgreSQL 연결
│   │   ├── redis.ts                   # Redis 연결
│   │   ├── influxdb.ts                # InfluxDB 연결
│   │   └── env.ts                     # 환경변수 검증 (zod)
│   ├── shared/                        # 공유 유틸리티
│   │   ├── errors/
│   │   │   ├── AppError.ts
│   │   │   ├── NotFoundError.ts
│   │   │   └── ForbiddenError.ts
│   │   ├── utils/
│   │   │   ├── lotNumber.util.ts      # LOT 번호 생성
│   │   │   ├── datetime.util.ts
│   │   │   ├── response.util.ts       # 표준 응답 헬퍼
│   │   │   └── asyncHandler.ts        # try/catch 래퍼
│   │   └── types/
│   │       └── common.types.ts
│   ├── jobs/                          # 스케줄 작업 (node-cron)
│   │   ├── dailyReport.job.ts
│   │   └── dataCleanup.job.ts
│   ├── app.ts                         # Express 앱 설정
│   └── server.ts                      # 서버 진입점
├── .eslintrc.json
├── .prettierrc
├── tsconfig.json
└── package.json
```

### AI Service 구조 (Python FastAPI)

```
ai-service/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── router.py              # 라우터 집계
│   │       └── endpoints/
│   │           ├── anomaly.py         # 이상감지 엔드포인트
│   │           ├── quality.py         # 품질 예측
│   │           ├── production.py      # 생산 최적화
│   │           └── chat.py            # AI 채팅 인터페이스
│   ├── models/                        # ML 모델 파일
│   │   ├── anomaly_detector.py
│   │   └── quality_predictor.py
│   ├── services/                      # 비즈니스 로직
│   │   ├── anomaly_service.py
│   │   ├── quality_service.py
│   │   └── llm_service.py
│   ├── schemas/                       # Pydantic 스키마
│   │   ├── anomaly.py
│   │   ├── quality.py
│   │   └── common.py
│   ├── core/                          # 설정 및 공통
│   │   ├── config.py                  # 환경변수 설정
│   │   ├── security.py                # Internal Token 검증
│   │   └── database.py                # DB 연결
│   └── main.py                        # FastAPI 앱 진입점
├── requirements.txt
├── requirements-dev.txt
├── Dockerfile
└── .env.example
```

### Database 구조

```
database/
├── migrations/
│   ├── V1__init_schema.sql            # 초기 스키마 생성
│   ├── V2__seed_master_data.sql       # 기준정보 시드 데이터
│   └── V3__add_indexes.sql            # 인덱스 추가
└── seeds/
    └── dev_seed.sql                   # 개발용 샘플 데이터
```

---

## 2. 네이밍 컨벤션

### 전체 규칙 요약

| 대상 | 규칙 | 예시 |
|------|------|------|
| DB 테이블명 | snake_case | `receiving_items`, `production_lots` |
| DB 컬럼명 | snake_case | `receiving_date`, `lot_number` |
| API 요청/응답 JSON | camelCase | `receivingDate`, `lotNumber` |
| TypeScript 타입/인터페이스 | PascalCase | `ReceivingItem`, `ProductionLot` |
| TypeScript Enum | PascalCase (멤버는 UPPER_SNAKE) | `InspectionStatus.PASS`, `InspectionStatus.FAIL` |
| React 컴포넌트 파일 | PascalCase | `ReceivingList.tsx`, `LotBadge.tsx` |
| React 컴포넌트 | PascalCase | `ReceivingList`, `ProductionGantt` |
| Custom Hook | camelCase (use 접두사) | `useIncoming.ts`, `useAuthStore.ts` |
| Zustand store | camelCase (use 접두사) | `useAuthStore`, `useLayoutStore` |
| 유틸리티 함수 파일 | camelCase | `formatDate.ts`, `lotNumber.util.ts` |
| 상수 | UPPER_SNAKE_CASE | `MAX_FILE_SIZE`, `DEFAULT_PAGE_SIZE` |
| 환경변수 | UPPER_SNAKE_CASE | `DATABASE_URL`, `JWT_SECRET` |
| Next.js 라우트 폴더 | kebab-case | `incoming-inspection/`, `ai-agent/` |
| CSS Module 파일 | kebab-case | `lot-badge.module.css` |
| Python 파일/함수 | snake_case | `anomaly_service.py`, `detect_anomaly` |
| Python 클래스 | PascalCase | `AnomalyDetector`, `QualityPredictor` |

### LOT 번호 형식

```
KK-YYYYMMDD-{품목코드}-{NNN}

예시:
  KK-20260424-CABBAGE-001   # 배추 LOT
  KK-20260424-PEPPER-003    # 고춧가루 LOT
  KK-20260424-KIMCHI-012    # 완성 김치 LOT
```

- `KK`: 꽃순이김치 고유 접두사
- `YYYYMMDD`: 입고/생산 날짜
- `{품목코드}`: 기준정보 테이블의 item_code
- `{NNN}`: 당일 순번 (001~999)

### API 엔드포인트 규칙

```
GET    /api/v1/{resource}           # 목록 조회
GET    /api/v1/{resource}/:id       # 단건 조회
POST   /api/v1/{resource}           # 생성
PATCH  /api/v1/{resource}/:id       # 부분 수정
DELETE /api/v1/{resource}/:id       # 삭제

# 중첩 자원
GET    /api/v1/lots/:lotId/inspections
POST   /api/v1/lots/:lotId/inspections

# 액션 (동사)
POST   /api/v1/lots/:lotId/approve
POST   /api/v1/lots/:lotId/reject
POST   /api/v1/auth/refresh
```

---

## 3. Git 브랜치 전략

### 브랜치 구조

```
main          ─── 프로덕션 배포 브랜치 (직접 push 금지)
│
develop       ─── 통합 개발 브랜치 (PR 머지 대상)
│
├── feature/{module}/{task}    # 기능 개발
├── fix/{issue-number}         # 버그 수정
├── chore/{task}               # 설정, 의존성 등
└── hotfix/{issue}             # 프로덕션 긴급 수정
```

### 브랜치명 예시

```bash
feature/incoming/inspection-api       # 입고검사 API 개발
feature/frontend/lot-list-page        # LOT 목록 페이지
feature/ai/anomaly-detection          # 이상감지 서비스
fix/123                               # Issue #123 버그 수정
chore/docker-compose-setup            # Docker 설정
hotfix/production-lot-number-bug      # 프로덕션 긴급 수정
```

### PR 규칙

- PR 제목: 커밋 메시지 형식과 동일
- PR 본문: 변경 사항 요약, 테스트 방법, 스크린샷(UI 변경 시)
- 코드 리뷰: 최소 1명 승인 후 머지
- Squash merge 권장 (develop → main은 merge commit)

---

## 4. 커밋 메시지 형식

### 형식

```
{type}({scope}): {subject}

[body - 선택사항]

[footer - 선택사항]
```

### type 종류

| type | 설명 |
|------|------|
| `feat` | 새 기능 추가 |
| `fix` | 버그 수정 |
| `refactor` | 기능 변경 없는 코드 개선 |
| `style` | 코드 포맷, 세미콜론 등 (기능 무관) |
| `test` | 테스트 코드 추가/수정 |
| `docs` | 문서 변경 |
| `chore` | 빌드, 패키지, 설정 변경 |
| `perf` | 성능 개선 |

### scope 예시

```
backend, frontend, ai-service, infra, db, auth, incoming, inventory,
production, quality, shipment, master, reports, ai
```

### 커밋 예시

```bash
feat(backend): 입고검사 LOT 생성 API 구현
fix(frontend): 재고 조회 페이지네이션 오류 수정
chore(infra): Docker Compose 설정 추가
refactor(backend): asyncHandler 패턴으로 에러 처리 통일
feat(ai-service): 센서 이상감지 엔드포인트 추가
test(backend): 입고검사 서비스 단위 테스트 작성
docs(design): 컨벤션 문서 초안 작성
```

---

## 5. Frontend 코딩 표준

### Next.js App Router 기본 원칙

```tsx
// 기본: Server Component (async 허용, 직접 DB/API 호출)
// app/(mes)/incoming/page.tsx
export default async function IncomingPage() {
  const data = await fetchIncomingList(); // 서버에서 직접 fetching
  return <IncomingList data={data} />;
}

// 인터랙션 필요 시만 'use client'
// features/incoming/components/IncomingForm.tsx
'use client';

import { useState } from 'react';

export function IncomingForm() {
  const [isOpen, setIsOpen] = useState(false);
  // ...
}
```

### TypeScript 설정

```json
// tsconfig.json (strict mode 필수)
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

### 컴포넌트 작성 규칙

```tsx
// 1. named export 사용 (default export는 page.tsx, layout.tsx에만)
export function ReceivingList({ data, onSelect }: ReceivingListProps) {}

// 2. Props 타입은 컴포넌트 파일 내 또는 types/ 폴더에 정의
interface ReceivingListProps {
  data: ReceivingItem[];
  onSelect: (id: string) => void;
  isLoading?: boolean;
}

// 3. 조건부 렌더링에서 null 반환 명시
if (!data) return null;

// 4. 리스트 렌더링 시 key는 인덱스 대신 고유 ID 사용
{data.map((item) => (
  <ReceivingRow key={item.id} item={item} />
))}
```

### TanStack Query 패턴

```tsx
// features/incoming/hooks/useIncoming.ts
export function useIncomingList(filter?: IncomingFilter) {
  return useQuery({
    queryKey: ['incoming', filter],
    queryFn: () => incomingApi.getList(filter),
    staleTime: 1000 * 60,        // 1분
    gcTime: 1000 * 60 * 5,       // 5분
  });
}

export function useCreateIncoming() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: incomingApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incoming'] });
      toast.success('입고 등록이 완료되었습니다.');
    },
    onError: (error) => handleApiError(error),
  });
}
```

### Zustand store 패턴

```tsx
// stores/useAuthStore.ts
interface AuthState {
  user: User | null;
  token: string | null;
  setUser: (user: User) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setUser: (user) => set({ user }),
      setToken: (token) => set({ token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'auth-storage' }
  )
);
```

### 접근성 (WCAG 2.1 AA)

```tsx
// 모든 인터랙티브 요소에 aria-label 또는 aria-labelledby
<button aria-label="입고 항목 삭제">
  <Trash2Icon />
</button>

// 상태 변화 알림
<div role="status" aria-live="polite">
  {isLoading ? '로딩 중...' : ''}
</div>

// 색상에만 의존하지 않는 상태 표시 (아이콘 + 색상 병용)
<Badge variant="destructive">
  <AlertCircle className="mr-1 h-3 w-3" />
  불합격
</Badge>
```

---

## 6. Backend 코딩 표준

### asyncHandler 패턴

모든 Route Handler에서 try/catch를 반복하지 않고 asyncHandler를 사용합니다.

```typescript
// shared/utils/asyncHandler.ts
import { Request, Response, NextFunction } from 'express';

type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export const asyncHandler = (fn: AsyncRouteHandler) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

// 사용 예시: auth.routes.ts
router.post('/login', asyncHandler(authController.login));
router.get('/me', authenticate, asyncHandler(authController.getMe));
```

### 표준 에러 클래스

```typescript
// shared/errors/AppError.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

// shared/errors/NotFoundError.ts
export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource}을(를) 찾을 수 없습니다.`, 404, 'NOT_FOUND');
  }
}

// shared/errors/ForbiddenError.ts
export class ForbiddenError extends AppError {
  constructor(message: string = '접근 권한이 없습니다.') {
    super(message, 403, 'FORBIDDEN');
  }
}

// shared/errors/ValidationError.ts
export class ValidationError extends AppError {
  public readonly details: Array<{ field: string; message: string }>;

  constructor(details: Array<{ field: string; message: string }>) {
    super('입력값이 올바르지 않습니다.', 400, 'VALIDATION_ERROR');
    this.details = details;
  }
}
```

### Controller-Service-Repository 패턴

```typescript
// Controller: HTTP 요청/응답 처리만 담당
export class IncomingController {
  constructor(private readonly service: IncomingService) {}

  getList = async (req: Request, res: Response): Promise<void> => {
    const { page = 1, limit = 20, status } = req.query;
    const result = await this.service.getList({ page: +page, limit: +limit, status });
    res.json(createSuccessResponse(result));
  };
}

// Service: 비즈니스 로직 처리
export class IncomingService {
  constructor(private readonly repo: IncomingRepository) {}

  async getList(filter: IncomingFilter): Promise<PaginatedResult<IncomingItem>> {
    return this.repo.findAll(filter);
  }

  async create(dto: CreateIncomingDto, userId: string): Promise<IncomingItem> {
    const lotNumber = generateLotNumber(dto.itemCode);
    return this.repo.create({ ...dto, lotNumber, createdBy: userId });
  }
}

// Repository: 데이터베이스 접근만 담당
export class IncomingRepository {
  async findAll(filter: IncomingFilter): Promise<PaginatedResult<IncomingItem>> {
    // SQL 쿼리 실행
  }
}
```

### 표준 응답 헬퍼

```typescript
// shared/utils/response.util.ts
export function createSuccessResponse<T>(
  data: T,
  meta?: Record<string, unknown>
): ApiSuccessResponse<T> {
  return {
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };
}

export function createPaginatedResponse<T>(
  items: T[],
  pagination: PaginationMeta
): ApiPaginatedResponse<T> {
  return {
    data: items,
    pagination,
    meta: { timestamp: new Date().toISOString() },
  };
}
```

---

## 7. AI Service 코딩 표준

### FastAPI 기본 구조

```python
# app/api/v1/endpoints/anomaly.py
from fastapi import APIRouter, Depends, HTTPException
from app.schemas.anomaly import AnomalyRequest, AnomalyResponse
from app.services.anomaly_service import AnomalyService
from app.core.security import verify_internal_token

router = APIRouter(prefix="/anomaly", tags=["anomaly"])

@router.post("/detect", response_model=AnomalyResponse)
async def detect_anomaly(
    request: AnomalyRequest,
    service: AnomalyService = Depends(),
    _: None = Depends(verify_internal_token),  # Internal API 인증
):
    """센서 데이터 이상감지"""
    return await service.detect(request)
```

### Pydantic 스키마 규칙

```python
# app/schemas/anomaly.py
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class SensorReading(BaseModel):
    sensor_id: str = Field(..., description="센서 ID")
    value: float = Field(..., description="센서 값")
    unit: str = Field(..., description="단위 (°C, %, ppm 등)")
    recorded_at: datetime

class AnomalyRequest(BaseModel):
    lot_number: str
    readings: list[SensorReading]
    model_version: Optional[str] = "latest"

class AnomalyResponse(BaseModel):
    lot_number: str
    is_anomaly: bool
    confidence: float = Field(..., ge=0.0, le=1.0)
    anomaly_type: Optional[str] = None
    recommendation: Optional[str] = None
    detected_at: datetime
```

---

## 8. API 응답 형식 표준

### 성공 응답

```json
{
  "data": { ... },
  "meta": {
    "timestamp": "2026-04-24T09:00:00Z",
    "requestId": "uuid-v4"
  }
}
```

### 페이지네이션 응답

```json
{
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  },
  "meta": {
    "timestamp": "2026-04-24T09:00:00Z"
  }
}
```

### 에러 응답

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "입력값이 올바르지 않습니다.",
    "details": [
      { "field": "lotNumber", "message": "LOT 번호 형식이 올바르지 않습니다." },
      { "field": "quantity", "message": "수량은 0보다 커야 합니다." }
    ]
  },
  "meta": {
    "timestamp": "2026-04-24T09:00:00Z"
  }
}
```

### HTTP 상태 코드 사용 기준

| 상황 | 코드 |
|------|------|
| 조회 성공 | 200 OK |
| 생성 성공 | 201 Created |
| 업데이트 성공 | 200 OK |
| 삭제 성공 | 204 No Content |
| 입력값 오류 | 400 Bad Request |
| 인증 필요 | 401 Unauthorized |
| 권한 없음 | 403 Forbidden |
| 리소스 없음 | 404 Not Found |
| 중복 리소스 | 409 Conflict |
| 서버 오류 | 500 Internal Server Error |

---

## 9. 데이터베이스 컨벤션

### 테이블 설계 규칙

```sql
-- 1. 모든 테이블에 공통 컬럼 포함
CREATE TABLE receiving_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lot_number    VARCHAR(50) NOT NULL UNIQUE,  -- KK-YYYYMMDD-CODE-NNN
  -- ... 도메인 컬럼 ...
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by    UUID REFERENCES users(id),
  deleted_at    TIMESTAMPTZ          -- Soft delete
);

-- 2. updated_at 자동 갱신 트리거
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON receiving_items
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
```

### 마이그레이션 규칙

- 파일명: `V{번호}__{설명}.sql` (언더스코어 2개)
- 순번은 절대 변경 금지 (이미 실행된 마이그레이션)
- 롤백 스크립트를 함께 작성 (주석으로)
- DDL 변경은 새 마이그레이션 파일로 처리 (기존 파일 수정 금지)

```sql
-- V1__init_schema.sql
-- 롤백: DROP TABLE IF EXISTS receiving_items CASCADE;
CREATE TABLE receiving_items ( ... );

-- V2__seed_master_data.sql
INSERT INTO item_types (code, name) VALUES
  ('CABBAGE', '배추'),
  ('PEPPER', '고춧가루'),
  ('GARLIC', '마늘');
```

---

## 10. 환경 분리 전략

### 환경 파일

| 파일 | 용도 | Git 추적 |
|------|------|----------|
| `.env.example` | 환경변수 템플릿 | 추적 (값 없음) |
| `.env.development` | 로컬 개발 | 제외 (.gitignore) |
| `.env.staging` | 스테이징 | 제외 |
| `.env.production` | 프로덕션 | 제외 (CI/CD 주입) |

### 환경별 설정 예시

```typescript
// backend/src/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']),
  PORT: z.string().default('4000'),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  // ...
});

export const env = envSchema.parse(process.env);
```

---

## 11. 코드 품질 도구

### ESLint 설정 (TypeScript)

```json
// .eslintrc.json
{
  "extends": [
    "next/core-web-vitals",
    "plugin:@typescript-eslint/recommended-type-checked"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn",
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "import/order": ["error", { "alphabetize": { "order": "asc" } }]
  }
}
```

### Prettier 설정

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "all",
  "printWidth": 100,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

### Python (ai-service)

```ini
# pyproject.toml
[tool.ruff]
line-length = 100
select = ["E", "F", "I", "N", "UP"]

[tool.mypy]
strict = true
python_version = "3.11"
```

---

## 12. 로컬 개발 환경 설정 (Windows 기준)

### PostgreSQL 16 설치 및 DB 생성

```powershell
# 1. PostgreSQL 16 설치
# https://www.postgresql.org/download/windows/ 에서 인스톨러 다운로드
# 설치 시 포트: 5432, 슈퍼유저: postgres

# 2. DB 및 사용자 생성 (psql 또는 pgAdmin 사용)
psql -U postgres
```

```sql
-- psql 내부에서 실행
CREATE USER kkotsuni WITH PASSWORD 'your_password_here';
CREATE DATABASE kkotsuni_mes OWNER kkotsuni;
GRANT ALL PRIVILEGES ON DATABASE kkotsuni_mes TO kkotsuni;
\q
```

```powershell
# 3. 마이그레이션 실행
cd backend
cp .env.example .env        # 환경변수 설정 후
node src/db/migrate.js      # 또는: pnpm migrate
```

### Redis 설치 (선택)

**방법 A — WSL2 사용 (권장)**
```bash
# WSL2 Ubuntu 터미널에서
sudo apt update && sudo apt install redis-server -y
sudo service redis-server start
redis-cli ping  # PONG 응답 확인
```

**방법 B — Memurai (Windows 네이티브)**
```
https://www.memurai.com/get-memurai 에서 다운로드
설치 후 서비스 자동 시작 (포트 6379)
```

**방법 C — Redis를 사용하지 않는 경우**
- 개발 초기에는 Redis 없이 메모리 캐시로 대체 가능
- `REDIS_URL` 환경변수를 비워두면 메모리 폴백 동작

### InfluxDB 설치 (선택)

```powershell
# Windows 인스톨러: https://portal.influxdata.com/downloads/
# 설치 후 http://localhost:8086 에서 UI 접속
# 초기 설정: Org=kkotsuni, Bucket=mes-sensors

# 또는 Chocolatey 사용
choco install influxdb2
```

### 앱 실행 방법

```powershell
# 터미널 1 — Backend (Node.js Express, Port 4000)
cd backend
pnpm install
pnpm dev

# 터미널 2 — Frontend (Next.js, Port 3000)
cd frontend
pnpm install
pnpm dev

# 터미널 3 — AI Service (Python FastAPI, Port 8000)
cd ai-service
python -m venv .venv
.venv\Scripts\activate    # Windows
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
```

### 개발 환경 확인

```
Backend API:   http://localhost:4000/api/v1/health
Frontend:      http://localhost:3000
AI Service:    http://localhost:8000/docs      (FastAPI Swagger UI)
PostgreSQL:    localhost:5432 (pgAdmin or DBeaver)
InfluxDB UI:   http://localhost:8086 (선택)
```

---

## 13. MES 도메인 특화 컨벤션

### 검사 결과 상태값

```typescript
// 공통 상수 (frontend + backend 공유)
export const INSPECTION_STATUS = {
  PENDING: 'PENDING',       // 검사 대기
  PASS: 'PASS',             // 합격
  FAIL: 'FAIL',             // 불합격
  CONDITIONAL: 'CONDITIONAL', // 조건부 합격
} as const;

export type InspectionStatus = typeof INSPECTION_STATUS[keyof typeof INSPECTION_STATUS];
```

### LOT 번호 생성 유틸

```typescript
// backend/src/shared/utils/lotNumber.util.ts
export function generateLotNumber(itemCode: string, date: Date = new Date()): string {
  const dateStr = format(date, 'yyyyMMdd');
  const seq = getNextSequence(itemCode, date); // DB에서 당일 순번 조회
  return `KK-${dateStr}-${itemCode.toUpperCase()}-${String(seq).padStart(3, '0')}`;
}
// 결과: KK-20260424-CABBAGE-001
```

### 품질 기준값 (HACCP 관련)

```typescript
// domain/rules/qualityRules.ts
export const QUALITY_THRESHOLDS = {
  KIMCHI: {
    pH_MIN: 4.2,
    pH_MAX: 4.8,
    SALINITY_MIN: 1.5,   // %
    SALINITY_MAX: 3.0,
    TEMPERATURE_MAX: 4,   // °C (냉장 보관)
  },
  FERMENTATION: {
    pH_TARGET: 4.5,
    LACTIC_ACID_MIN: 0.4, // %
  },
} as const;
```

### 알림 우선순위

```typescript
export const ALERT_PRIORITY = {
  CRITICAL: 'CRITICAL',   // 즉시 대응 (이상감지, HACCP 위반)
  HIGH: 'HIGH',           // 1시간 내 대응 (품질 기준 초과)
  MEDIUM: 'MEDIUM',       // 당일 대응 (재고 부족 임박)
  LOW: 'LOW',             // 업무 시간 내 확인
} as const;
```
