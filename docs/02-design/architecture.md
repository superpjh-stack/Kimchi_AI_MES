# 꽃순이김치 AI_MES 시스템 아키텍처 설계서

**Version**: 1.0 | **Date**: 2026-04-24 | **Level**: Enterprise (중소기업 최적화)

---

## 설계 원칙

| 원칙 | 적용 방식 |
|------|-----------|
| **Right-Sizing** | 중소기업 규모(20-50명)에 맞는 최소 복잡도 |
| **Graceful Degradation** | AI 서비스 장애 시에도 MES 핵심 기능 동작 |
| **Boring Technology** | 검증된 기술 우선, 신기술 최소화 |
| **Vertical Slice First** | 도메인 단위 기능 완성 후 수평 확장 |

**오버엔지니어링 방지**:
- Kubernetes (❌) → Docker Compose + 단일 VM (✅)
- Microservices (❌) → Modular Monolith + AI 서비스 분리 (✅)
- Kafka (❌) → Redis Pub/Sub (✅)

---

## 1. 전체 시스템 아키텍처

### 서비스 간 통신 흐름

```
┌──────────────────────────────────────────────────────────────┐
│                          사용자 계층                           │
│  [경영진/Web]  [공장장/Web]  [품질관리/Tablet]  [생산직/Mobile] │
└──────────────────────┬───────────────────────────────────────┘
                       │ HTTPS
        ┌──────────────▼──────────────┐
        │  Nginx Reverse Proxy (443)   │
        │  - SSL Termination           │
        │  - Rate Limiting             │
        └──────┬───────────┬──────────┘
               │           │
        ┌──────▼──┐  ┌─────▼──────┐  ┌────────────┐
        │Next.js  │  │Express API │  │FastAPI AI  │
        │(: 3000) │  │(Port 4000) │  │(Port 8000) │
        └─────────┘  └──────┬─────┘  └──────┬─────┘
                            │◄──────────────┤
                            │  Internal HTTP│
          ┌─────────────────┼───────────────┘
          ▼                 ▼
  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
  │ PostgreSQL 16│  │  Redis 7     │  │  InfluxDB v2 │
  │ (Port 5432)  │  │  (Port 6379) │  │  (Port 8086) │
  │트랜잭션/마스터│  │세션/캐시/PubSub│  │센서/시계열   │
  └──────────────┘  └──────────────┘  └──────────────┘
```

### 데이터 흐름

```
[센서/PLC] ─MQTT─► [Express Gateway] ─┬─► [InfluxDB] (원본)
                                        ├─► [Redis Pub/Sub] (실시간 알림)
                                        └─► [FastAPI AI] (이상감지)
                                                  │ 이상 판정
                    ┌─────────────────────────────┼────────────┐
                    ▼                             ▼            ▼
             [PostgreSQL]                [Redis Pub/Sub]  [Express API]
             (알람 기록)                 (WebSocket Push) (대응 조치)
                                                  │
                                            [Next.js UI]
                                          (실시간 대시보드)
```

---

## 2. 백엔드 아키텍처 (Express.js)

### 폴더 구조

```
backend/
├── src/
│   ├── config/               # 환경설정 (DB, Redis, InfluxDB, Logger)
│   ├── api/
│   │   └── v1/
│   │       ├── auth/         # 인증 (controller, service, repository, validator, routes)
│   │       ├── users/
│   │       ├── production/   # 생산관리
│   │       ├── quality/      # 품질관리
│   │       ├── inventory/    # 재고관리
│   │       ├── equipment/    # 설비관리
│   │       ├── sensors/      # 센서 데이터 수신
│   │       └── alerts/       # 이상 알림
│   ├── middlewares/          # auth, rbac, error, logger, rateLimit, validator
│   ├── services/             # aiClient, mqtt, notification, websocket
│   ├── domain/               # 순수 비즈니스 로직 (entities, rules)
│   ├── utils/
│   ├── app.js
│   └── server.js
├── migrations/               # Knex 마이그레이션
├── seeds/                    # 초기 데이터
└── .env.example
```

### 레이어 분리 (단방향 의존)

```
Routes → Controller → Service → Repository → Database
```

- **Controller**: HTTP 요청/응답 처리, 입력 검증, Service 호출
- **Service**: 비즈니스 로직, 트랜잭션 관리
- **Repository**: DB 접근 (Parameterized Query 강제)

### 미들웨어 체인

```javascript
helmet() → cors() → express.json() → requestLogger
→ rateLimiter → routes → errorHandler
```

---

## 3. 프론트엔드 아키텍처 (Next.js App Router)

### 폴더 구조

```
frontend/src/
├── app/
│   ├── (auth)/login/         # 인증 라우트 그룹
│   └── (dashboard)/          # 메인 앱 (Sidebar 레이아웃)
│       ├── production/
│       ├── quality/
│       ├── inventory/
│       └── reports/
├── components/
│   ├── ui/                   # shadcn/ui 기반
│   ├── charts/               # Recharts 래퍼
│   └── domain/               # 도메인 특화 (production, quality)
├── features/                 # 기능별 모듈 (hooks, api, types, components)
├── lib/                      # api-client, query-client, websocket
├── stores/                   # Zustand (auth, ui, notification)
└── hooks/                    # useAuth, useWebSocket
```

### 상태 관리 전략

| 상태 유형 | 도구 |
|-----------|------|
| 서버 상태 | TanStack Query (React Query) |
| 전역 UI 상태 | Zustand |
| 인증 상태 | Zustand + persist |
| 폼 상태 | React Hook Form |
| URL 상태 | useSearchParams |

---

## 4. AI 서비스 아키텍처 (Python FastAPI)

### AI 모델 선택

| 모델 | 용도 | 근거 |
|------|------|------|
| **Isolation Forest** | 실시간 다변량 이상감지 | 라벨 불필요, 수 ms 추론 |
| **LSTM Autoencoder** | 숙성 공정 시계열 패턴 | 시계열 강점 |
| **Random Forest** | 품질 등급 분류 | 해석 가능성 우수 |

### Graceful Degradation
- AI 서비스 3회 연속 실패 → 30초간 호출 차단 (Circuit Breaker)
- Fallback: 규칙 기반 간이 이상감지 (`temp > 25 || pH < 3.5`)

---

## 5. 보안 & 인증

### JWT 이중 토큰
- **Access Token**: 15분, Authorization 헤더
- **Refresh Token**: 7일, httpOnly Cookie + Redis 저장 (Rotation)

### RBAC 4-Role

| 역할 | 권한 |
|------|------|
| EXECUTIVE (경영진) | 전체 읽기, 리포트, 사용자 관리 |
| MANAGER (공장장) | 생산 전체 CRUD, 알림 대응 |
| QUALITY_MANAGER | 품질 검사/이력 CRUD, AI 조치 |
| OPERATOR (생산직원) | 본인 할당 작업만 |

---

## 6. Docker Compose 구성

```
Services:
  nginx        443/80  (SSL Termination, Rate Limiting)
  frontend     3000    (Next.js)
  backend      4000    (Express API)
  ai-service   8000    (FastAPI, mem limit: 2G)
  postgres     5432    (PostgreSQL 16)
  redis        6379    (세션/캐시/Pub/Sub)
  influxdb     8086    (org: kkotsuni, bucket: mes-sensors)
  backup       -       (cron 02:00, 3-2-1 백업 전략)
```

### 환경변수 파일 전략
```
.env.example          # 템플릿 (Git 포함)
.env.development      # 로컬 개발 (Git 제외)
.env.production       # 프로덕션 (서버에만 존재)
```

---

## 7. 인프라 & 배포

### 인프라 (단일 VM)
- AWS EC2 t3.large 또는 온프레미스 서버 (8GB RAM, 4 vCPU, 200GB SSD)
- 예상 비용: 월 $80-150 (Kubernetes 대비 70% 절감)

### CI/CD (GitHub Actions)
- `staging` 브랜치 → 자동 배포
- `main` 브랜치 → 수동 승인 후 배포

### 백업 (3-2-1 규칙)
| 유형 | 주기 | 로컬 보관 | S3 보관 |
|------|------|-----------|---------|
| PostgreSQL | 매일 02:00 | 30일 | 1년 |
| InfluxDB | 주 1회 | 4주 | 3개월 |
| 업로드 파일 | 매일 | 30일 | 1년 |

---

## 8. 확장 로드맵

| 트리거 | 다음 단계 |
|--------|-----------|
| 동시 사용자 100+ | DB VM 분리 (2-tier) |
| 공장 2개 이상 | Multi-tenancy |
| 센서 500개+ | Kafka + InfluxDB 샤딩 |
| 팀 5명+ | Kubernetes 검토 |
