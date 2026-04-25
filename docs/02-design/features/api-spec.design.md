# 꽃순이김치 AI MES REST API 설계서

**문서번호**: KIM-MES-API-001
**버전**: v1.0
**작성일**: 2026-04-24
**상태**: 초안
**대상 프로젝트**: 평창꽃순이김치 AI 특화 스마트공장 MES

---

## 목차

1. [API 기본 설계 원칙](#1-api-기본-설계-원칙)
2. [인증/인가 API](#2-인증인가-api)
3. [품목 마스터 API](#3-품목-마스터-api)
4. [거래처 마스터 API](#4-거래처-마스터-api)
5. [설비 마스터 API](#5-설비-마스터-api)
6. [입고 관리 API](#6-입고-관리-api)
7. [검사 관리 API](#7-검사-관리-api)
8. [재고 관리 API](#8-재고-관리-api)
9. [생산 관리 API](#9-생산-관리-api)
10. [출하 관리 API](#10-출하-관리-api)
11. [AI 이상감지 API](#11-ai-이상감지-api)
12. [대시보드 API](#12-대시보드-api)
13. [WebSocket 이벤트 설계](#13-websocket-이벤트-설계)
14. [주요 복잡 API 상세 설계](#14-주요-복잡-api-상세-설계)
15. [에러 코드 정의](#15-에러-코드-정의)
16. [API 보안 설계](#16-api-보안-설계)
17. [AI Service 내부 API](#17-ai-service-내부-api)

---

## 1. API 기본 설계 원칙

### 1.1 서버 구성 및 버저닝 전략

```
[Frontend (Next.js)]
        │
        ▼
[Backend API Server]  — Node.js + Express.js (Port 4000)
   /api/v1/...
        │
        ▼ (내부 mTLS)
[AI Service]          — Python FastAPI (Port 8000)
   /internal/ai/...
```

**실행 환경**: Docker 컨테이너 없이 **로컬 PostgreSQL 16 / Redis 7 / InfluxDB v2** 를 직접 설치/구동 (온프레미스 공장 서버). Backend(Node.js)와 AI Service(Python)는 PM2 또는 systemd 로 프로세스 관리. 개발자 로컬 환경에서도 동일하게 네이티브로 실행.

- 기본 URL: `/api/v1/`
- 형식: URI Path Versioning
- 예시: `https://mes.kkotsoon.co.kr/api/v1/items`
- Breaking Change 발생 시에만 major 버전 증가
- 하위 호환성 유지 기간: 구버전 6개월 지원 후 Deprecation
- 버전 Deprecation 시 `Deprecation: true` 응답 헤더 포함

### 1.2 인증/인가 방식

```
Authorization: Bearer <AccessToken>
```

| 토큰 종류 | 유효기간 | 저장 위치 |
|---|---|---|
| Access Token (JWT) | 15분 | 메모리 (클라이언트) |
| Refresh Token (JWT) | 7일 | HttpOnly Cookie |

**JWT Access Token Payload:**
```json
{
  "sub": "usr_a1b2c3d4",
  "email": "manager01@kkotsoon.co.kr",
  "name": "김공장",
  "role": "MANAGER",
  "factory_id": "factory_pyeongchang_01",
  "iat": 1745500000,
  "exp": 1745500900
}
```

**역할(Role) 계층:**
```
ADMIN > MANAGER > OPERATOR > VIEWER
```

| 역할 | 설명 | 주요 권한 |
|---|---|---|
| ADMIN | 시스템 관리자 | 전체 모듈 CRUD + 사용자 관리 |
| MANAGER | 공장장/생산팀장 | 기준정보 CRUD + 승인 권한 |
| OPERATOR | 작업자 | 실적 등록/검사 입력 + 조회 |
| VIEWER | 임원/외부 | 읽기 전용 (대시보드) |

### 1.3 RBAC 권한 매트릭스 (4개 역할 × 11개 모듈)

기호: `C=Create, R=Read, U=Update, D=Delete, A=Approve`

| 모듈 | ADMIN | MANAGER | OPERATOR | VIEWER |
|---|---|---|---|---|
| 1. 인증 `/auth` | CRUD | CRUD | CRUD | CRUD |
| 2. 품목 `/items` | CRUD | CRUD | R | R |
| 3. 거래처 `/partners` | CRUD | CRUD | R | R |
| 4. 설비 `/equipment` | CRUD | CRUD + U(status) | R + U(status) | R |
| 5. 입고 `/receiving` | CRUDA | CRUDA | CRU | R |
| 6. 검사 `/inspection` | CRUDA | CRUDA | CRU | R |
| 7. 재고 `/inventory` | CRUD | CRU + adjust | R + count | R |
| 8. 생산 `/production` | CRUDA | CRUDA | CRU(results) | R |
| 9. 출하 `/shipment` | CRUDA | CRUDA | CRU | R |
| 10. AI 이상 `/anomaly` | CRUD | CRUD + resolve | R + acknowledge | R |
| 11. 대시보드 `/dashboard` | R | R | R | R |

**구현 방식**: Express middleware `authorize(['ADMIN','MANAGER'])` 로 역할 검증

### 1.4 Refresh Token Rotation 플로우

```
[Client]                       [Backend]                  [Redis]
   │                              │                          │
   │ 1. POST /login (email/pw)    │                          │
   │ ───────────────────────────> │                          │
   │                              │ 2. AT + RT 생성           │
   │                              │ 3. RT SHA256 해시 저장    │
   │                              │ ──────────────────────── │
   │                              │    SET rt:{userId}:{jti} │
   │                              │        EX 604800         │
   │ 4. {accessToken}, Set-Cookie │                          │
   │ <─────────────────────────── │                          │
   │                              │                          │
   │ 5. AT 만료 → POST /refresh   │                          │
   │ ───────────────────────────> │                          │
   │                              │ 6. RT 해시 조회/검증      │
   │                              │ ──────────────────────── │
   │                              │ 7. 기존 RT 삭제 + 신규 RT │
   │                              │    (Rotation)            │
   │                              │ ──────────────────────── │
   │ 8. 새 AT + Set-Cookie(새 RT) │                          │
   │ <─────────────────────────── │                          │
```

**보안 포인트**:
- Refresh Token은 DB에 원본이 아닌 `SHA-256(token)` 해시만 저장
- 1회 사용 후 즉시 삭제 + 신규 발급 (Reuse Detection)
- 도용 감지 시 해당 사용자 모든 RT 일괄 무효화

### 1.5 페이징 표준

**Request Query Parameters:**
```
?page=1&limit=20&sortBy=createdAt&sortOrder=desc
```

| 파라미터 | 타입 | 기본값 | 설명 |
|---|---|---|---|
| page | integer | 1 | 페이지 번호 (1-based) |
| limit | integer | 20 | 페이지당 항목 수 (최대 100) |
| sortBy | string | createdAt | 정렬 기준 필드 |
| sortOrder | string | desc | asc \| desc |

**Response 구조:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### 1.6 필터링 파라미터 표준

```
?status=ACTIVE&dateFrom=2026-04-01&dateTo=2026-04-30&search=배추
```

| 파라미터 | 형식 | 예시 |
|---|---|---|
| dateFrom | YYYY-MM-DD | 2026-04-01 |
| dateTo | YYYY-MM-DD | 2026-04-30 |
| search | string | 배추 |
| status | string | ACTIVE, INACTIVE |
| ids | string (comma) | id1,id2,id3 |

### 1.7 표준 응답 구조

**성공 응답:**
```json
{
  "success": true,
  "data": {},
  "message": "처리되었습니다.",
  "timestamp": "2026-04-24T10:30:00.000Z"
}
```

**에러 응답:**
```json
{
  "success": false,
  "error": {
    "code": "ITEM_001",
    "message": "품목을 찾을 수 없습니다.",
    "detail": "itemId: 99999 does not exist",
    "timestamp": "2026-04-24T10:30:00.000Z",
    "requestId": "req_xyz789"
  }
}
```

### 1.8 날짜 형식 (ISO 8601)

| 상황 | 형식 | 예시 |
|---|---|---|
| Query 파라미터 | YYYY-MM-DD | 2026-04-24 |
| Request Body / Response | ISO 8601 UTC | 2026-04-24T10:30:00.000Z |
| 표시용 (KST) | 클라이언트 변환 | 2026-04-24 19:30:00 |

### 1.9 공통 HTTP 상태 코드

| 코드 | 의미 | 사용 예 |
|---|---|---|
| 200 | OK | 조회/수정 성공 |
| 201 | Created | 생성 성공 |
| 204 | No Content | 삭제 성공 |
| 400 | Bad Request | 유효성 실패 |
| 401 | Unauthorized | 인증 실패 |
| 403 | Forbidden | 권한 부족 |
| 404 | Not Found | 리소스 없음 |
| 409 | Conflict | 상태 충돌(중복, 이미 처리됨) |
| 422 | Unprocessable Entity | 비즈니스 규칙 위반 |
| 429 | Too Many Requests | Rate Limit 초과 |
| 500 | Internal Server Error | 서버 오류 |

---

## 2. 인증/인가 API

### POST /api/v1/auth/login

로그인 (Access Token + Refresh Token 발급)

**권한**: Public

**Request Body:**
```json
{
  "email": "manager01@kkotsoon.co.kr",
  "password": "P@ssw0rd!23"
}
```

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| email | string | ✓ | 이메일 (최대 100자) |
| password | string | ✓ | 비밀번호 (8자 이상) |

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "usr_a1b2c3d4",
      "email": "manager01@kkotsoon.co.kr",
      "name": "김공장",
      "role": "MANAGER",
      "factoryId": "factory_pyeongchang_01"
    }
  },
  "message": "로그인 성공"
}
```

**Set-Cookie Header (서버 자동 설정):**
```
Set-Cookie: refreshToken=eyJ...; HttpOnly; Secure; SameSite=Strict;
            Max-Age=604800; Path=/api/v1/auth
```

**Response 401:**
```json
{
  "success": false,
  "error": {
    "code": "AUTH_001",
    "message": "이메일 또는 비밀번호가 올바르지 않습니다."
  }
}
```

**Response 429:**
```json
{
  "success": false,
  "error": {
    "code": "AUTH_007",
    "message": "로그인 시도 횟수 초과. 5분 후 다시 시도하세요."
  }
}
```

---

### POST /api/v1/auth/refresh

Access Token 갱신 (Refresh Token Rotation 적용)

**권한**: 유효한 Refresh Token (HttpOnly Cookie)

**Request**: Cookie 자동 전송 (Body 없음)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```

**Set-Cookie Header**: 새 Refresh Token 재발급

**Response 401:**
```json
{
  "success": false,
  "error": {
    "code": "AUTH_003",
    "message": "Refresh Token이 만료되었습니다. 다시 로그인해주세요."
  }
}
```

---

### POST /api/v1/auth/logout

로그아웃 (Redis Refresh Token 삭제)

**권한**: 로그인된 모든 역할

**Request**: Authorization Header + Cookie

**처리 로직**:
1. Refresh Token에서 `jti` 추출
2. `DEL rt:{userId}:{jti}` 실행
3. `Set-Cookie` 헤더로 쿠키 즉시 만료

**Response 200:**
```json
{
  "success": true,
  "message": "로그아웃 되었습니다."
}
```

---

### GET /api/v1/auth/me

현재 사용자 정보 조회

**권한**: 로그인된 모든 역할

**Headers**: `Authorization: Bearer <AccessToken>`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "usr_a1b2c3d4",
    "email": "manager01@kkotsoon.co.kr",
    "name": "김공장",
    "role": "MANAGER",
    "factoryId": "factory_pyeongchang_01",
    "permissions": ["items:write", "inventory:adjust", "production:approve"],
    "lastLoginAt": "2026-04-24T08:00:00.000Z"
  }
}
```

---

## 3. 품목 마스터 API

### GET /api/v1/items

품목 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&item_type=RAW_MATERIAL&search=배추&status=ACTIVE
```

| 파라미터 | 타입 | 필수 | 설명 |
|---|---|---|---|
| item_type | string | - | RAW_MATERIAL \| SUB_MATERIAL \| FINISHED |
| search | string | - | 품목명/품목코드 검색 |
| status | string | - | ACTIVE (기본) \| INACTIVE \| ALL |
| sortBy | string | - | itemCode \| itemName \| createdAt |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 101,
      "itemCode": "RM-CAB-001",
      "itemName": "배추 (절임용)",
      "itemType": "RAW_MATERIAL",
      "unit": "kg",
      "spec": "10kg/포대",
      "safetyStock": 500,
      "minStock": 100,
      "status": "ACTIVE",
      "createdAt": "2026-01-10T09:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1, "limit": 20, "total": 42, "totalPages": 3, "hasNext": true, "hasPrev": false
  }
}
```

---

### GET /api/v1/items/:id

품목 상세 조회

**권한**: 전체 역할

**Path Parameters:** `id` — 품목 ID (number)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 101,
    "itemCode": "RM-CAB-001",
    "itemName": "배추 (절임용)",
    "itemType": "RAW_MATERIAL",
    "unit": "kg",
    "spec": "10kg/포대",
    "safetyStock": 500,
    "minStock": 100,
    "shelfLifeDays": 14,
    "storageTemp": { "min": 0, "max": 4 },
    "barcode": "8801234567890",
    "memo": "국산, 평창 지역 우선 매입",
    "status": "ACTIVE",
    "createdAt": "2026-01-10T09:00:00.000Z",
    "updatedAt": "2026-03-15T14:20:00.000Z"
  }
}
```

**Response 404:**
```json
{
  "success": false,
  "error": { "code": "ITEM_001", "message": "품목을 찾을 수 없습니다." }
}
```

---

### POST /api/v1/items

품목 등록

**권한**: ADMIN, MANAGER

**Request Body:**
```json
{
  "itemCode": "FG-KIM-001",
  "itemName": "포기김치 5kg",
  "itemType": "FINISHED",
  "unit": "box",
  "spec": "5kg x 2팩/박스",
  "safetyStock": 200,
  "minStock": 50,
  "shelfLifeDays": 90,
  "storageTemp": { "min": 0, "max": 10 },
  "barcode": "8801234567999",
  "memo": "대형마트 납품용"
}
```

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| itemCode | string | ✓ | 고유 코드 (최대 20자) |
| itemName | string | ✓ | 품목명 (최대 100자) |
| itemType | string | ✓ | RAW_MATERIAL\|SUB_MATERIAL\|FINISHED |
| unit | string | ✓ | kg, ea, box 등 |
| spec | string | - | 규격 |
| safetyStock | number | - | 안전재고 |
| minStock | number | - | 최소재고 |
| shelfLifeDays | integer | - | 유통기한 (일) |
| storageTemp | object | - | `{min, max}` |

**Response 201:**
```json
{
  "success": true,
  "data": { "id": 205, "itemCode": "FG-KIM-001", "createdAt": "2026-04-24T10:00:00.000Z" },
  "message": "품목이 등록되었습니다."
}
```

**Response 409:**
```json
{
  "success": false,
  "error": { "code": "ITEM_002", "message": "이미 존재하는 품목 코드입니다." }
}
```

---

### PUT /api/v1/items/:id

품목 수정 (부분 수정)

**권한**: ADMIN, MANAGER

**Path Parameters:** `id` — 품목 ID

**Request Body:** (변경할 필드만 포함)
```json
{
  "safetyStock": 300,
  "minStock": 80,
  "memo": "성수기 안전재고 상향 조정"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": { "id": 205, "updatedAt": "2026-04-24T11:00:00.000Z" },
  "message": "품목이 수정되었습니다."
}
```

---

### DELETE /api/v1/items/:id

품목 비활성화 (소프트 삭제)

**권한**: ADMIN

**처리 로직**: `status = 'INACTIVE'` 로 변경. 재고/거래 이력이 남아있어 실제 삭제하지 않음.

**Response 200:**
```json
{
  "success": true,
  "message": "품목이 비활성화되었습니다."
}
```

**Response 409:**
```json
{
  "success": false,
  "error": {
    "code": "ITEM_003",
    "message": "진행 중인 생산계획에서 사용 중인 품목은 비활성화할 수 없습니다."
  }
}
```

---

### GET /api/v1/items/:id/inventory

품목별 재고 현황

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "itemId": 101,
    "itemCode": "RM-CAB-001",
    "itemName": "배추 (절임용)",
    "unit": "kg",
    "totalQty": 1250,
    "availableQty": 1050,
    "reservedQty": 200,
    "safetyStock": 500,
    "status": "SUFFICIENT",
    "byLocation": [
      { "location": "냉장창고-A", "qty": 800, "lotCount": 3 },
      { "location": "냉장창고-B", "qty": 450, "lotCount": 2 }
    ],
    "byLot": [
      { "lotNo": "LOT-20260420-CAB-001", "qty": 500, "expiryDate": "2026-05-04" },
      { "lotNo": "LOT-20260422-CAB-002", "qty": 450, "expiryDate": "2026-05-06" }
    ]
  }
}
```

---

### GET /api/v1/items/low-stock

최소재고 미달 품목 목록

**권한**: 전체 역할

**Query Parameters:**
```
?item_type=RAW_MATERIAL&factoryId=factory_pyeongchang_01
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "itemId": 101,
      "itemCode": "RM-CAB-001",
      "itemName": "배추 (절임용)",
      "currentQty": 80,
      "minStock": 100,
      "safetyStock": 500,
      "shortage": 20,
      "severity": "CRITICAL"
    },
    {
      "itemId": 103,
      "itemCode": "RM-RAD-001",
      "itemName": "무 (김치용)",
      "currentQty": 45,
      "minStock": 50,
      "safetyStock": 200,
      "shortage": 5,
      "severity": "WARNING"
    }
  ]
}
```

---

## 4. 거래처 마스터 API

### GET /api/v1/partners

거래처 목록 조회

**권한**: ADMIN, MANAGER, OPERATOR, VIEWER

**Query Parameters:**
```
?page=1&limit=20&partner_type=CUSTOMER&search=롯데&status=ACTIVE
```

| 파라미터 | 설명 |
|---|---|
| partner_type | CUSTOMER (납품처) \| SUPPLIER (구매처) \| BOTH |
| search | 업체명/대표자명/사업자번호 |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 51,
      "partnerCode": "CUST-001",
      "partnerName": "롯데마트 본사",
      "partnerType": "CUSTOMER",
      "bizNo": "110-81-12345",
      "ceoName": "이대표",
      "contactName": "김구매",
      "contactPhone": "02-1234-5678",
      "address": "서울 송파구 올림픽로",
      "paymentTerms": "월말 30일",
      "status": "ACTIVE"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 23, "totalPages": 2, "hasNext": true, "hasPrev": false }
}
```

---

### GET /api/v1/partners/:id

거래처 상세 조회

**권한**: 전체 역할

---

### POST /api/v1/partners

거래처 등록

**권한**: ADMIN, MANAGER

**Request Body:**
```json
{
  "partnerCode": "SUP-015",
  "partnerName": "평창배추영농조합",
  "partnerType": "SUPPLIER",
  "bizNo": "234-56-78901",
  "ceoName": "박농부",
  "contactName": "박농부",
  "contactPhone": "033-333-1234",
  "address": "강원 평창군 대화면",
  "paymentTerms": "익월 15일",
  "handledItems": [101, 103],
  "memo": "10월~12월 성수기 우선 공급"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": { "id": 78, "partnerCode": "SUP-015", "createdAt": "2026-04-24T10:00:00.000Z" }
}
```

---

### PUT /api/v1/partners/:id

거래처 수정

**권한**: ADMIN, MANAGER

---

### DELETE /api/v1/partners/:id

거래처 비활성화

**권한**: ADMIN

---

### GET /api/v1/partners/:id/receivings

특정 거래처 입고 이력

**권한**: ADMIN, MANAGER, VIEWER

**Query Parameters:**
```
?dateFrom=2026-04-01&dateTo=2026-04-30&page=1&limit=20
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "receivingId": 1021,
      "receivingNo": "RCV-20260420-001",
      "itemName": "배추 (절임용)",
      "qty": 1000,
      "unit": "kg",
      "receivedDate": "2026-04-20",
      "status": "ACCEPTED",
      "amount": 1500000
    }
  ],
  "summary": {
    "totalReceivings": 8,
    "totalAmount": 12000000,
    "avgPassRate": 98.5
  },
  "pagination": { "page": 1, "limit": 20, "total": 8, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

---

### GET /api/v1/partners/:id/shipments

특정 거래처 출하 이력

**권한**: ADMIN, MANAGER, VIEWER

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "shipmentId": 802,
      "shipmentNo": "SHP-20260422-003",
      "itemName": "포기김치 5kg",
      "qty": 50,
      "unit": "box",
      "shippedDate": "2026-04-22",
      "status": "DELIVERED",
      "amount": 3750000
    }
  ],
  "summary": {
    "totalShipments": 15,
    "totalAmount": 52500000,
    "avgDeliveryLeadtime": 1.2
  }
}
```

---

## 5. 설비 마스터 API

### GET /api/v1/equipment

설비 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?process=SALTING&status=RUNNING&factoryId=factory_pyeongchang_01
```

| 파라미터 | 설명 |
|---|---|
| process | WASHING \| CUTTING \| SALTING \| MIXING \| PACKAGING |
| status | RUNNING \| IDLE \| MAINTENANCE \| BREAKDOWN |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 11,
      "equipmentCode": "EQ-SALT-001",
      "equipmentName": "절임탱크 #1",
      "process": "SALTING",
      "manufacturer": "㈜푸드머신",
      "model": "FM-ST-2000",
      "installDate": "2024-05-01",
      "capacity": 2000,
      "capacityUnit": "kg",
      "location": "2공장-A라인",
      "status": "RUNNING",
      "lastMaintenanceDate": "2026-03-15",
      "nextMaintenanceDate": "2026-06-15"
    }
  ]
}
```

---

### GET /api/v1/equipment/:id

설비 상세 조회

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 11,
    "equipmentCode": "EQ-SALT-001",
    "equipmentName": "절임탱크 #1",
    "process": "SALTING",
    "manufacturer": "㈜푸드머신",
    "model": "FM-ST-2000",
    "capacity": 2000,
    "capacityUnit": "kg",
    "installDate": "2024-05-01",
    "inspectionCycleDays": 90,
    "sensors": [
      { "sensorId": "TEMP-01", "type": "TEMPERATURE", "unit": "°C" },
      { "sensorId": "SAL-01", "type": "SALINITY", "unit": "%" }
    ],
    "currentStatus": {
      "status": "RUNNING",
      "since": "2026-04-24T08:00:00.000Z",
      "currentLot": "LOT-20260424-CAB-001",
      "operator": "박작업"
    },
    "todayOee": { "availability": 92.5, "performance": 88.0, "quality": 99.2, "oee": 80.8 }
  }
}
```

---

### POST /api/v1/equipment

**권한**: ADMIN, MANAGER

**Request Body:**
```json
{
  "equipmentCode": "EQ-PKG-003",
  "equipmentName": "포장기 #3",
  "process": "PACKAGING",
  "manufacturer": "㈜대한기계",
  "model": "DH-PKG-3000",
  "capacity": 60,
  "capacityUnit": "box/min",
  "installDate": "2026-04-20",
  "inspectionCycleDays": 30,
  "location": "2공장-B라인"
}
```

**Response 201:** `{ "success": true, "data": { "id": 15, ... } }`

---

### PUT /api/v1/equipment/:id

**권한**: ADMIN, MANAGER

---

### PUT /api/v1/equipment/:id/status

설비 상태 변경

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "status": "MAINTENANCE",
  "reason": "정기 점검 — 3개월 주기",
  "expectedReturnAt": "2026-04-24T17:00:00.000Z"
}
```

| status | 설명 | 재고 영향 |
|---|---|---|
| RUNNING | 가동 중 | - |
| IDLE | 대기 | - |
| MAINTENANCE | 점검 중 | 해당 설비 생산계획 자동 일시정지 |
| BREAKDOWN | 고장 | 알림 자동 발송 + 가동률 집계 제외 |

**Response 200:**
```json
{
  "success": true,
  "data": {
    "equipmentId": 11,
    "previousStatus": "RUNNING",
    "status": "MAINTENANCE",
    "changedAt": "2026-04-24T14:00:00.000Z"
  },
  "message": "설비 상태가 변경되었습니다."
}
```

**WebSocket 이벤트**: `equipment_status_change` 채널로 브로드캐스트

---

### GET /api/v1/equipment/:id/anomalies

설비별 이상이력

**권한**: 전체 역할

**Query Parameters:**
```
?dateFrom=2026-04-01&dateTo=2026-04-24&severity=HIGH
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "anomalyId": 401,
      "detectedAt": "2026-04-22T14:23:00.000Z",
      "anomalyType": "TEMP_ABNORMAL",
      "severity": "HIGH",
      "title": "절임탱크 온도 이탈",
      "description": "기준 2~6°C 대비 8.3°C 관측",
      "status": "RESOLVED",
      "resolvedAt": "2026-04-22T14:45:00.000Z"
    }
  ],
  "summary": {
    "total": 3,
    "open": 0,
    "resolved": 3,
    "avgResolutionMin": 22
  }
}
```

---

### GET /api/v1/equipment/:id/oee

OEE 지표 (가동률 x 성능률 x 품질률)

**권한**: 전체 역할

**Query Parameters:**
```
?period=today | week | month | custom
?dateFrom=2026-04-01&dateTo=2026-04-24
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "equipmentId": 11,
    "equipmentName": "절임탱크 #1",
    "period": { "from": "2026-04-24T00:00:00.000Z", "to": "2026-04-24T23:59:59.999Z" },
    "oee": 80.8,
    "breakdown": {
      "availability": {
        "value": 92.5,
        "plannedMin": 960,
        "actualRunMin": 888,
        "downtimeMin": 72
      },
      "performance": {
        "value": 88.0,
        "idealCycleSec": 45,
        "actualCycleSec": 51.1
      },
      "quality": {
        "value": 99.2,
        "totalUnits": 1000,
        "defectUnits": 8
      }
    },
    "trend": [
      { "date": "2026-04-22", "oee": 78.3 },
      { "date": "2026-04-23", "oee": 79.5 },
      { "date": "2026-04-24", "oee": 80.8 }
    ]
  }
}
```

---

### GET /api/v1/equipment/status-summary

전체 설비 가동 현황 (대시보드용)

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "total": 18,
    "running": 12,
    "idle": 3,
    "maintenance": 2,
    "breakdown": 1,
    "utilizationRate": 66.7,
    "byProcess": [
      { "process": "WASHING", "total": 3, "running": 3 },
      { "process": "SALTING", "total": 5, "running": 4, "maintenance": 1 },
      { "process": "MIXING", "total": 4, "running": 2, "idle": 2 },
      { "process": "PACKAGING", "total": 6, "running": 3, "breakdown": 1, "maintenance": 1, "idle": 1 }
    ]
  }
}
```

---

## 6. 입고 관리 API

### GET /api/v1/receiving

입고 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&dateFrom=2026-04-01&dateTo=2026-04-30&status=PENDING&partnerId=78
```

| status | 의미 |
|---|---|
| PENDING | 입고 대기 |
| INSPECTING | 검사 중 |
| ACCEPTED | 합격/재고 반영 완료 |
| REJECTED | 반품 |
| PARTIAL | 부분 합격 |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1021,
      "receivingNo": "RCV-20260424-001",
      "itemName": "배추 (절임용)",
      "partnerName": "평창배추영농조합",
      "plannedQty": 1000,
      "actualQty": 995,
      "unit": "kg",
      "receivedDate": "2026-04-24",
      "status": "INSPECTING",
      "createdAt": "2026-04-24T08:30:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 12, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

---

### GET /api/v1/receiving/:id

입고 상세 조회

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 1021,
    "receivingNo": "RCV-20260424-001",
    "itemId": 101,
    "itemCode": "RM-CAB-001",
    "itemName": "배추 (절임용)",
    "partnerId": 78,
    "partnerName": "평창배추영농조합",
    "plannedQty": 1000,
    "actualQty": 995,
    "unit": "kg",
    "unitPrice": 1500,
    "totalAmount": 1492500,
    "vehicleNo": "강원12가3456",
    "driverName": "김운전",
    "receivedDate": "2026-04-24",
    "receivedBy": "박입고",
    "status": "INSPECTING",
    "inspectionId": 3301,
    "memo": "1차 출하분",
    "createdAt": "2026-04-24T08:30:00.000Z"
  }
}
```

---

### POST /api/v1/receiving

입고 등록

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "itemId": 101,
  "partnerId": 78,
  "plannedQty": 1000,
  "actualQty": 995,
  "unit": "kg",
  "unitPrice": 1500,
  "vehicleNo": "강원12가3456",
  "driverName": "김운전",
  "receivedDate": "2026-04-24",
  "memo": "1차 출하분"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 1021,
    "receivingNo": "RCV-20260424-001",
    "status": "PENDING",
    "createdAt": "2026-04-24T08:30:00.000Z"
  },
  "message": "입고가 등록되었습니다."
}
```

**비즈니스 로직**:
- `receivingNo` 자동 채번: `RCV-{YYYYMMDD}-{일일 일련번호 3자리}`
- 초기 상태: `PENDING`

---

### PUT /api/v1/receiving/:id

**권한**: ADMIN, MANAGER, OPERATOR (본인 등록건만)

---

### PUT /api/v1/receiving/:id/status

입고 상태 변경 (단순 상태 전환)

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "status": "INSPECTING",
  "memo": "검사 시작"
}
```

**상태 전이 규칙**:
```
PENDING → INSPECTING → ACCEPTED
                    → REJECTED
                    → PARTIAL
```

---

### POST /api/v1/receiving/:id/accept

**입고 확정 (합격 처리 → 재고 자동 반영, LOT 채번)**

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "acceptedQty": 995,
  "rejectedQty": 0,
  "storageLocation": "냉장창고-A",
  "expiryDate": "2026-05-08",
  "memo": "검사 통과, 전량 입고 처리"
}
```

**처리 로직** (트랜잭션): → [14.1 상세 설계 참조](#141-post-receivingidaccept-입고-확정--재고-반영)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "receivingId": 1021,
    "status": "ACCEPTED",
    "lot": {
      "id": 5501,
      "lotNo": "LOT-20260424-CAB-001",
      "itemId": 101,
      "qty": 995,
      "unit": "kg",
      "storageLocation": "냉장창고-A",
      "expiryDate": "2026-05-08",
      "status": "AVAILABLE"
    },
    "inventoryTransaction": {
      "id": 9921,
      "transactionType": "RECEIVING",
      "qty": 995,
      "afterQty": 2045
    }
  },
  "message": "입고가 확정되었습니다. LOT이 생성되고 재고에 반영되었습니다."
}
```

---

### POST /api/v1/receiving/:id/reject

반품 처리

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "rejectReason": "품질 불량 — 이물질 혼입 10% 초과",
  "rejectedQty": 995,
  "returnVehicleNo": "강원12가3456",
  "memo": "반품 처리, 거래처 통보 완료"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "receivingId": 1021,
    "status": "REJECTED",
    "rejectedAt": "2026-04-24T10:00:00.000Z"
  },
  "message": "반품 처리되었습니다."
}
```

---

## 7. 검사 관리 API

### GET /api/v1/inspection

검사 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&inspection_type=RECEIVING&result=PASS&dateFrom=2026-04-01
```

| inspection_type | 설명 |
|---|---|
| RECEIVING | 입고 검사 |
| IN_PROCESS | 공정 검사 |
| FINAL | 출하 검사 |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 3301,
      "inspectionNo": "INS-20260424-001",
      "inspectionType": "RECEIVING",
      "targetType": "receiving",
      "targetId": 1021,
      "itemName": "배추 (절임용)",
      "lotNo": null,
      "inspectorName": "김검사",
      "inspectedAt": "2026-04-24T09:00:00.000Z",
      "result": "PASS",
      "approvedBy": "박관리",
      "approvedAt": "2026-04-24T09:30:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 45, "totalPages": 3, "hasNext": true, "hasPrev": false }
}
```

---

### GET /api/v1/inspection/:id

검사 상세 조회

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 3301,
    "inspectionNo": "INS-20260424-001",
    "inspectionType": "RECEIVING",
    "targetType": "receiving",
    "targetId": 1021,
    "itemId": 101,
    "itemName": "배추 (절임용)",
    "inspectorId": "usr_insp01",
    "inspectorName": "김검사",
    "inspectedAt": "2026-04-24T09:00:00.000Z",
    "parameters": {
      "appearance": "GOOD",
      "weight": { "expected": 995, "actual": 995, "unit": "kg" },
      "temperature": { "standard": { "min": 0, "max": 4 }, "actual": 2.5, "unit": "°C" },
      "moisture": 92.5,
      "pesticide": "PASS",
      "foreignObject": "NONE"
    },
    "result": "PASS",
    "photos": [
      "https://kim-mes-cdn.cloudfront.net/inspection/3301/photo1.jpg"
    ],
    "memo": "육안 및 잔류농약 검사 통과",
    "approvedBy": "박관리",
    "approvedAt": "2026-04-24T09:30:00.000Z",
    "haccpCcp": ["CCP1-원료검수"]
  }
}
```

---

### POST /api/v1/inspection

검사 등록

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "inspectionType": "RECEIVING",
  "targetType": "receiving",
  "targetId": 1021,
  "inspectorId": "usr_insp01",
  "inspectedAt": "2026-04-24T09:00:00.000Z",
  "parameters": {
    "appearance": "GOOD",
    "temperature": 2.5,
    "moisture": 92.5,
    "pesticide": "PASS",
    "foreignObject": "NONE"
  },
  "result": "PASS",
  "memo": "육안 및 잔류농약 검사 통과"
}
```

| 필드 | 필수 | 설명 |
|---|---|---|
| inspectionType | ✓ | RECEIVING\|IN_PROCESS\|FINAL |
| targetType | ✓ | receiving\|production_result\|shipment |
| targetId | ✓ | 대상 FK |
| parameters | ✓ | JSONB, 검사 유형별 스키마 |
| result | ✓ | PASS\|FAIL\|CONDITIONAL |

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 3301,
    "inspectionNo": "INS-20260424-001",
    "status": "PENDING_APPROVAL",
    "createdAt": "2026-04-24T09:05:00.000Z"
  }
}
```

---

### PUT /api/v1/inspection/:id

검사 데이터 수정 (승인 전만 가능)

**권한**: ADMIN, MANAGER, OPERATOR (본인 등록)

---

### PUT /api/v1/inspection/:id/approve

검사 승인 (최종 확정)

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "approvalComment": "기준 충족 확인"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "inspectionId": 3301,
    "result": "PASS",
    "approvedBy": "usr_mgr01",
    "approvedAt": "2026-04-24T09:30:00.000Z",
    "status": "APPROVED"
  },
  "message": "검사가 승인되었습니다."
}
```

**비즈니스 로직**:
- 승인 후에는 수정 불가 (Audit Trail)
- 입고 검사 승인 시 → 자동으로 `receiving` 상태 `INSPECTING → READY_TO_ACCEPT` 로 전이

---

### GET /api/v1/inspection/haccp-report

HACCP 검사 보고서 생성

**권한**: MANAGER, ADMIN, VIEWER

**Query Parameters:**
```
?dateFrom=2026-04-01&dateTo=2026-04-30&format=json | pdf
```

**Response 200 (JSON):**
```json
{
  "success": true,
  "data": {
    "period": { "from": "2026-04-01", "to": "2026-04-30" },
    "summary": {
      "totalInspections": 125,
      "passed": 123,
      "failed": 2,
      "passRate": 98.4
    },
    "byCcp": [
      {
        "ccp": "CCP1-원료검수",
        "inspections": 42,
        "passRate": 100,
        "criticalLimit": "외관 양호, 온도 ≤4°C, 잔류농약 PASS"
      },
      {
        "ccp": "CCP2-절임공정",
        "inspections": 38,
        "passRate": 97.4,
        "criticalLimit": "염도 10±2%, 온도 2~6°C, 72시간"
      },
      {
        "ccp": "CCP3-금속검출",
        "inspections": 45,
        "passRate": 97.8,
        "criticalLimit": "Fe 2.0mm / SUS 2.5mm 이하"
      }
    ],
    "deviations": [
      {
        "inspectionNo": "INS-20260415-012",
        "date": "2026-04-15",
        "ccp": "CCP2-절임공정",
        "deviation": "염도 7.2% (기준 미달)",
        "correctiveAction": "재염장 처리, LOT 분리 보관"
      }
    ]
  }
}
```

**Response 200 (PDF)**: `Content-Type: application/pdf`, 첨부 파일로 반환

---

### GET /api/v1/inspection/pass-rate

합격률 통계

**권한**: 전체 역할

**Query Parameters:**
```
?period=today|week|month&groupBy=type|item|inspector
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "period": "month",
    "overall": { "total": 125, "passed": 123, "passRate": 98.4 },
    "byType": [
      { "type": "RECEIVING", "total": 42, "passed": 42, "passRate": 100 },
      { "type": "IN_PROCESS", "total": 38, "passed": 37, "passRate": 97.4 },
      { "type": "FINAL", "total": 45, "passed": 44, "passRate": 97.8 }
    ],
    "trend": [
      { "date": "2026-04-22", "passRate": 98.0 },
      { "date": "2026-04-23", "passRate": 98.5 },
      { "date": "2026-04-24", "passRate": 99.0 }
    ]
  }
}
```

---

## 8. 재고 관리 API

### GET /api/v1/inventory

재고 현황 목록

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=50&item_type=RAW_MATERIAL&location=냉장창고-A&low_stock=true
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "itemId": 101,
      "itemCode": "RM-CAB-001",
      "itemName": "배추 (절임용)",
      "unit": "kg",
      "totalQty": 1250,
      "availableQty": 1050,
      "reservedQty": 200,
      "safetyStock": 500,
      "minStock": 100,
      "lotCount": 5,
      "status": "SUFFICIENT",
      "oldestLotExpiryDate": "2026-05-02"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 42, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

| status | 기준 |
|---|---|
| SUFFICIENT | availableQty >= safetyStock |
| WARNING | availableQty < safetyStock && >= minStock |
| CRITICAL | availableQty < minStock |
| OUT_OF_STOCK | availableQty = 0 |

---

### GET /api/v1/inventory/:item_id

품목별 재고 상세

**권한**: 전체 역할

**Response 200:** (3.1 GET /items/:id/inventory 와 동일 구조)

---

### POST /api/v1/inventory/adjust

재고 조정 (증감 수동 보정)

**권한**: ADMIN, MANAGER

**Request Body:**
```json
{
  "itemId": 101,
  "lotId": 5501,
  "adjustType": "DECREASE",
  "qty": 5,
  "unit": "kg",
  "reason": "폐기 — 곰팡이 발견",
  "adjustedBy": "usr_mgr01",
  "memo": "곰팡이 발견된 2포대 폐기 처리"
}
```

| adjustType | 설명 |
|---|---|
| INCREASE | 증가 (양수) |
| DECREASE | 차감 (양수로 입력, 내부에서 차감) |
| CORRECT | 절대값 보정 (실사 기반) |

**Response 200:**
```json
{
  "success": true,
  "data": {
    "transactionId": 9945,
    "itemId": 101,
    "lotId": 5501,
    "beforeQty": 500,
    "adjustQty": -5,
    "afterQty": 495,
    "reason": "폐기 — 곰팡이 발견",
    "adjustedAt": "2026-04-24T11:00:00.000Z"
  },
  "message": "재고가 조정되었습니다."
}
```

---

### GET /api/v1/inventory/transactions

재고 거래내역 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=50&itemId=101&transactionType=RECEIVING&dateFrom=2026-04-01
```

| transactionType | 설명 |
|---|---|
| RECEIVING | 입고 |
| SHIPMENT | 출하 |
| PRODUCTION_IN | 생산 투입 (차감) |
| PRODUCTION_OUT | 생산 완료 (증가) |
| ADJUST | 수동 조정 |
| COUNT | 실사 보정 |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 9921,
      "transactionNo": "TXN-20260424-00023",
      "transactionType": "RECEIVING",
      "itemId": 101,
      "itemName": "배추 (절임용)",
      "lotNo": "LOT-20260424-CAB-001",
      "qty": 995,
      "unit": "kg",
      "beforeQty": 1050,
      "afterQty": 2045,
      "refType": "receiving",
      "refId": 1021,
      "operatorName": "박입고",
      "transactedAt": "2026-04-24T09:45:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 127, "totalPages": 3, "hasNext": true, "hasPrev": false }
}
```

---

### GET /api/v1/inventory/expiry-alert

유통기한 임박 재고 조회

**권한**: 전체 역할

**Query Parameters:**
```
?within_days=7 | 14 | 30
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "lotId": 5480,
      "lotNo": "LOT-20260418-CAB-002",
      "itemName": "배추 (절임용)",
      "qty": 200,
      "unit": "kg",
      "expiryDate": "2026-05-02",
      "daysRemaining": 8,
      "severity": "WARNING",
      "storageLocation": "냉장창고-A"
    },
    {
      "lotId": 5475,
      "lotNo": "LOT-20260415-CAB-001",
      "itemName": "배추 (절임용)",
      "qty": 150,
      "unit": "kg",
      "expiryDate": "2026-04-29",
      "daysRemaining": 5,
      "severity": "CRITICAL",
      "storageLocation": "냉장창고-B"
    }
  ],
  "summary": {
    "critical": 1,
    "warning": 1,
    "totalValueAtRisk": 525000
  }
}
```

---

### GET /api/v1/inventory/lot/:lot_no

LOT 추적 (정방향 — 이 LOT의 원료가 어디로 갔는가)

**권한**: 전체 역할

**Path Parameters:** `lot_no` — LOT 번호 문자열

**Response 200:**
```json
{
  "success": true,
  "data": {
    "lot": {
      "id": 5501,
      "lotNo": "LOT-20260424-CAB-001",
      "itemName": "배추 (절임용)",
      "initialQty": 995,
      "currentQty": 745,
      "consumedQty": 250,
      "unit": "kg",
      "storageLocation": "냉장창고-A",
      "expiryDate": "2026-05-08"
    },
    "origin": {
      "receivingId": 1021,
      "receivingNo": "RCV-20260424-001",
      "partnerName": "평창배추영농조합",
      "receivedDate": "2026-04-24",
      "inspectionResult": "PASS"
    },
    "consumption": [
      {
        "consumedAt": "2026-04-24T10:00:00.000Z",
        "qty": 250,
        "unit": "kg",
        "usedIn": {
          "productionResultId": 7701,
          "resultLotNo": "LOT-PRD-20260424-KIM-001",
          "productName": "포기김치 5kg"
        }
      }
    ],
    "downstreamLots": [
      {
        "lotNo": "LOT-PRD-20260424-KIM-001",
        "qty": 45,
        "unit": "box",
        "status": "IN_INVENTORY"
      }
    ]
  }
}
```

---

### POST /api/v1/inventory/count

재고 실사 등록

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "countNo": "CNT-20260424-001",
  "countDate": "2026-04-24",
  "location": "냉장창고-A",
  "items": [
    {
      "itemId": 101,
      "lotId": 5501,
      "systemQty": 995,
      "countedQty": 993,
      "difference": -2,
      "reason": "계량 오차"
    },
    {
      "itemId": 103,
      "lotId": 5502,
      "systemQty": 500,
      "countedQty": 498,
      "difference": -2,
      "reason": "계량 오차"
    }
  ],
  "countedBy": "usr_ope01",
  "verifiedBy": "usr_mgr01"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "countId": 501,
    "countNo": "CNT-20260424-001",
    "totalItems": 2,
    "totalDifference": -4,
    "status": "PENDING_APPROVAL",
    "createdAt": "2026-04-24T17:00:00.000Z"
  },
  "message": "재고 실사가 등록되었습니다. MANAGER 승인 후 재고에 반영됩니다."
}
```

---

## 9. 생산 관리 API

### 9.1 생산계획

### GET /api/v1/production/plans

생산계획 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&dateFrom=2026-04-22&dateTo=2026-04-28&status=APPROVED&productId=205
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 9001,
      "planNo": "PLAN-20260424-001",
      "planDate": "2026-04-24",
      "productId": 205,
      "productName": "포기김치 5kg",
      "plannedQty": 50,
      "unit": "box",
      "equipmentId": 11,
      "equipmentName": "절임탱크 #1",
      "shift": "DAY",
      "status": "APPROVED",
      "approvedBy": "김공장",
      "approvedAt": "2026-04-23T17:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 8, "totalPages": 1, "hasNext": false, "hasPrev": false }
}
```

---

### GET /api/v1/production/plans/daily

일간 생산계획 (대시보드용)

**권한**: 전체 역할

**Query Parameters:** `?date=2026-04-24`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "date": "2026-04-24",
    "summary": {
      "totalPlans": 5,
      "approved": 5,
      "inProgress": 3,
      "completed": 1,
      "plannedTotalQty": 250,
      "actualTotalQty": 85,
      "achievementRate": 34.0
    },
    "byShift": [
      {
        "shift": "DAY",
        "plans": [
          { "planNo": "PLAN-20260424-001", "productName": "포기김치 5kg", "plannedQty": 50, "actualQty": 32, "status": "IN_PROGRESS" }
        ]
      },
      {
        "shift": "NIGHT",
        "plans": [
          { "planNo": "PLAN-20260424-003", "productName": "총각김치 3kg", "plannedQty": 30, "actualQty": 0, "status": "APPROVED" }
        ]
      }
    ]
  }
}
```

---

### GET /api/v1/production/plans/weekly

주간 생산계획 (간트 차트용)

**권한**: 전체 역할

**Query Parameters:** `?weekStart=2026-04-20`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "weekStart": "2026-04-20",
    "weekEnd": "2026-04-26",
    "plans": [
      {
        "planNo": "PLAN-20260422-001",
        "productName": "포기김치 5kg",
        "equipmentName": "절임탱크 #1",
        "plannedStartAt": "2026-04-22T08:00:00.000Z",
        "plannedEndAt": "2026-04-22T17:00:00.000Z",
        "plannedQty": 50,
        "status": "COMPLETED"
      }
    ]
  }
}
```

---

### POST /api/v1/production/plans

생산계획 등록

**권한**: ADMIN, MANAGER

**Request Body:**
```json
{
  "planDate": "2026-04-25",
  "productId": 205,
  "plannedQty": 60,
  "unit": "box",
  "equipmentId": 11,
  "shift": "DAY",
  "plannedStartAt": "2026-04-25T08:00:00.000Z",
  "plannedEndAt": "2026-04-25T17:00:00.000Z",
  "bom": [
    { "itemId": 101, "requiredQty": 350, "unit": "kg" },
    { "itemId": 103, "requiredQty": 80, "unit": "kg" },
    { "itemId": 120, "requiredQty": 15, "unit": "kg" }
  ],
  "memo": "롯데마트 납품분"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 9005,
    "planNo": "PLAN-20260425-001",
    "status": "DRAFT",
    "bomCheck": {
      "feasible": true,
      "shortages": []
    },
    "createdAt": "2026-04-24T15:00:00.000Z"
  }
}
```

---

### PUT /api/v1/production/plans/:id

**권한**: ADMIN, MANAGER (DRAFT 상태만 수정 가능)

---

### PUT /api/v1/production/plans/:id/approve

생산계획 승인

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "comment": "자재 수급 확인 완료, 승인"
}
```

**처리 로직**:
1. BOM 기반 원자재 재고 재검증
2. 설비 가동 여부 검증
3. 부족 재고 시 → 422 반환
4. 상태 `DRAFT → APPROVED` 전이
5. BOM 자재 → `reservedQty` 증가 (예약)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "planId": 9005,
    "status": "APPROVED",
    "approvedBy": "usr_mgr01",
    "approvedAt": "2026-04-24T16:00:00.000Z",
    "reservations": [
      { "itemId": 101, "reservedQty": 350, "lotNo": "LOT-20260424-CAB-001" }
    ]
  },
  "message": "생산계획이 승인되었습니다."
}
```

---

### PUT /api/v1/production/plans/:id/cancel

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "reason": "설비 고장으로 일정 변경"
}
```

**처리 로직**: 예약 재고 해제 + 상태 `CANCELLED`

---

### 9.2 생산실적

### GET /api/v1/production/results

생산실적 목록

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 7701,
      "resultNo": "RES-20260424-001",
      "planId": 9001,
      "planNo": "PLAN-20260424-001",
      "productName": "포기김치 5kg",
      "plannedQty": 50,
      "actualQty": 48,
      "defectQty": 2,
      "unit": "box",
      "lotNo": "LOT-PRD-20260424-KIM-001",
      "startedAt": "2026-04-24T08:15:00.000Z",
      "endedAt": "2026-04-24T16:45:00.000Z",
      "operatorName": "박작업",
      "status": "COMPLETED"
    }
  ]
}
```

---

### POST /api/v1/production/results

생산실적 등록

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "planId": 9001,
  "actualQty": 48,
  "defectQty": 2,
  "unit": "box",
  "startedAt": "2026-04-24T08:15:00.000Z",
  "endedAt": "2026-04-24T16:45:00.000Z",
  "operatorId": "usr_ope01",
  "equipmentId": 11,
  "consumedLots": [
    { "lotId": 5501, "consumedQty": 350, "unit": "kg" },
    { "lotId": 5502, "consumedQty": 80, "unit": "kg" }
  ],
  "processParameters": {
    "saltingTempAvg": 4.2,
    "saltingConcentrationAvg": 10.1,
    "saltingDurationHr": 72
  },
  "memo": "정상 생산, 불량 2박스는 외관 불량"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 7701,
    "resultNo": "RES-20260424-001",
    "lotNo": "LOT-PRD-20260424-KIM-001",
    "inventoryImpact": {
      "consumed": [
        { "lotNo": "LOT-20260424-CAB-001", "qty": 350, "unit": "kg" }
      ],
      "produced": {
        "newLotNo": "LOT-PRD-20260424-KIM-001",
        "qty": 48,
        "unit": "box",
        "storageLocation": "완제품창고-1"
      }
    },
    "status": "COMPLETED"
  },
  "message": "생산실적이 등록되었습니다. 재고에 반영되었습니다."
}
```

---

### PUT /api/v1/production/results/:id

**권한**: ADMIN, MANAGER (승인 전만)

---

### GET /api/v1/production/results/summary

생산실적 요약 (기간별 집계)

**권한**: 전체 역할

**Query Parameters:** `?dateFrom=2026-04-01&dateTo=2026-04-30&groupBy=day|product|shift`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "period": { "from": "2026-04-01", "to": "2026-04-30" },
    "overall": {
      "totalPlanned": 1200,
      "totalActual": 1145,
      "totalDefect": 18,
      "achievementRate": 95.4,
      "defectRate": 1.57,
      "unit": "box"
    },
    "byProduct": [
      { "productName": "포기김치 5kg", "planned": 800, "actual": 780, "defect": 10, "achievementRate": 97.5 },
      { "productName": "총각김치 3kg", "planned": 400, "actual": 365, "defect": 8, "achievementRate": 91.3 }
    ]
  }
}
```

---

### GET /api/v1/production/results/achievement

달성률 조회 (일자별)

**권한**: 전체 역할

**Query Parameters:** `?dateFrom=2026-04-18&dateTo=2026-04-24`

**Response 200:**
```json
{
  "success": true,
  "data": [
    { "date": "2026-04-22", "planned": 50, "actual": 48, "achievementRate": 96.0 },
    { "date": "2026-04-23", "planned": 60, "actual": 59, "achievementRate": 98.3 },
    { "date": "2026-04-24", "planned": 50, "actual": 48, "achievementRate": 96.0 }
  ]
}
```

---

### GET /api/v1/production/results/:id/traceability

**LOT 역추적 (완제품 LOT → 원료 LOT 전체 이력)**

**권한**: 전체 역할

→ [14.3 상세 설계 참조](#143-get-productionresultsidtraceability-lot-역추적)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "productionResult": {
      "id": 7701,
      "resultNo": "RES-20260424-001",
      "productName": "포기김치 5kg",
      "outputLotNo": "LOT-PRD-20260424-KIM-001",
      "qty": 48,
      "unit": "box",
      "producedAt": "2026-04-24T16:45:00.000Z"
    },
    "consumedRawMaterials": [
      {
        "itemName": "배추 (절임용)",
        "lotNo": "LOT-20260424-CAB-001",
        "consumedQty": 350,
        "unit": "kg",
        "origin": {
          "receivingNo": "RCV-20260424-001",
          "supplierName": "평창배추영농조합",
          "receivedDate": "2026-04-24",
          "inspectionResult": "PASS"
        }
      },
      {
        "itemName": "무 (김치용)",
        "lotNo": "LOT-20260422-RAD-002",
        "consumedQty": 80,
        "unit": "kg",
        "origin": {
          "receivingNo": "RCV-20260422-003",
          "supplierName": "강원무농협",
          "receivedDate": "2026-04-22"
        }
      }
    ],
    "inspections": [
      { "stage": "RECEIVING", "inspectionNo": "INS-20260424-001", "result": "PASS" },
      { "stage": "IN_PROCESS", "inspectionNo": "INS-20260424-005", "result": "PASS" },
      { "stage": "FINAL", "inspectionNo": "INS-20260424-008", "result": "PASS" }
    ],
    "equipment": [
      { "process": "SALTING", "equipmentName": "절임탱크 #1", "oee": 80.8 },
      { "process": "MIXING", "equipmentName": "혼합기 #2", "oee": 85.2 },
      { "process": "PACKAGING", "equipmentName": "포장기 #1", "oee": 78.5 }
    ],
    "shipments": [
      {
        "shipmentNo": "SHP-20260425-001",
        "customerName": "롯데마트 본사",
        "qty": 30,
        "unit": "box",
        "shippedAt": "2026-04-25T10:00:00.000Z"
      }
    ]
  }
}
```

---

## 10. 출하 관리 API

### GET /api/v1/shipment

출하 목록 조회

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&dateFrom=2026-04-01&status=PLANNED&customerId=51
```

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 802,
      "shipmentNo": "SHP-20260425-001",
      "customerName": "롯데마트 본사",
      "productName": "포기김치 5kg",
      "plannedQty": 30,
      "shippedQty": 0,
      "unit": "box",
      "plannedShipDate": "2026-04-25",
      "status": "PLANNED"
    }
  ]
}
```

---

### GET /api/v1/shipment/:id

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 802,
    "shipmentNo": "SHP-20260425-001",
    "customerId": 51,
    "customerName": "롯데마트 본사",
    "deliveryAddress": "경기 이천 물류센터",
    "items": [
      { "itemId": 205, "itemName": "포기김치 5kg", "plannedQty": 30, "unit": "box" }
    ],
    "vehicleNo": "경기34나5678",
    "driverName": "이배송",
    "driverPhone": "010-1234-5678",
    "plannedShipDate": "2026-04-25",
    "plannedArrivalDate": "2026-04-25",
    "totalAmount": 2250000,
    "status": "PLANNED",
    "memo": "오전 납품 요청",
    "createdAt": "2026-04-24T14:00:00.000Z"
  }
}
```

---

### POST /api/v1/shipment

출하 등록

**권한**: ADMIN, MANAGER, OPERATOR

**Request Body:**
```json
{
  "customerId": 51,
  "deliveryAddress": "경기 이천 물류센터",
  "items": [
    { "itemId": 205, "plannedQty": 30, "unit": "box", "unitPrice": 75000 }
  ],
  "vehicleNo": "경기34나5678",
  "driverName": "이배송",
  "driverPhone": "010-1234-5678",
  "plannedShipDate": "2026-04-25",
  "plannedArrivalDate": "2026-04-25",
  "memo": "오전 납품 요청"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 802,
    "shipmentNo": "SHP-20260425-001",
    "status": "PLANNED",
    "inventoryCheck": {
      "feasible": true,
      "reservations": [
        { "itemId": 205, "requiredQty": 30, "availableQty": 48 }
      ]
    }
  }
}
```

---

### PUT /api/v1/shipment/:id

**권한**: ADMIN, MANAGER (PLANNED 상태만)

---

### PUT /api/v1/shipment/:id/status

상태 변경

**권한**: ADMIN, MANAGER, OPERATOR

**상태 전이**:
```
PLANNED → LOADING → SHIPPED → DELIVERED
                          ↘ DELIVERY_FAIL
```

---

### POST /api/v1/shipment/:id/confirm

**출하 확정 (FIFO 재고 차감)**

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "shippedAt": "2026-04-25T09:30:00.000Z",
  "actualQuantities": [
    { "itemId": 205, "shippedQty": 30, "unit": "box" }
  ],
  "memo": "정상 출하 확정"
}
```

**처리 로직** → [14.2 상세 설계 참조](#142-post-shipmentidconfirm-출하-확정--fifo-재고-차감)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "shipmentId": 802,
    "status": "SHIPPED",
    "fifoConsumption": [
      {
        "itemId": 205,
        "consumedLots": [
          { "lotNo": "LOT-PRD-20260422-KIM-001", "qty": 18, "expiryDate": "2026-07-20" },
          { "lotNo": "LOT-PRD-20260424-KIM-001", "qty": 12, "expiryDate": "2026-07-22" }
        ]
      }
    ],
    "inventoryTransactions": [9950, 9951]
  },
  "message": "출하가 확정되었습니다. 재고가 차감되었습니다."
}
```

---

### GET /api/v1/shipment/delivery-schedule

납품 일정 조회

**권한**: 전체 역할

**Query Parameters:** `?dateFrom=2026-04-24&dateTo=2026-04-30`

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "date": "2026-04-25",
      "shipments": [
        {
          "shipmentNo": "SHP-20260425-001",
          "customerName": "롯데마트 본사",
          "productSummary": "포기김치 5kg x 30box",
          "plannedShipTime": "09:00",
          "status": "PLANNED"
        }
      ]
    }
  ]
}
```

---

## 11. AI 이상감지 API

### GET /api/v1/anomaly

이상감지 목록

**권한**: 전체 역할

**Query Parameters:**
```
?page=1&limit=20&status=OPEN&severity=HIGH&dateFrom=2026-04-01&equipmentId=11
```

| status | 설명 |
|---|---|
| OPEN | 미처리 |
| ACKNOWLEDGED | 확인됨 |
| RESOLVED | 조치 완료 |
| FALSE_POSITIVE | 오탐 |

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 401,
      "anomalyNo": "ANO-20260424-001",
      "detectedAt": "2026-04-24T14:23:00.000Z",
      "anomalyType": "TEMP_ABNORMAL",
      "severity": "HIGH",
      "source": "AI_MODEL_V2",
      "title": "절임탱크 #1 온도 이탈",
      "equipmentName": "절임탱크 #1",
      "status": "OPEN",
      "assignedTo": "usr_ope01"
    }
  ]
}
```

---

### GET /api/v1/anomaly/:id

이상감지 상세

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 401,
    "anomalyNo": "ANO-20260424-001",
    "detectedAt": "2026-04-24T14:23:00.000Z",
    "anomalyType": "TEMP_ABNORMAL",
    "severity": "HIGH",
    "source": "AI_MODEL_V2",
    "modelVersion": "salting-temp-v2.1",
    "confidence": 0.93,
    "title": "절임탱크 #1 온도 이탈",
    "description": "지난 10분간 온도가 8.3°C로 지속 유지되어 기준(2~6°C)을 초과",
    "equipmentId": 11,
    "equipmentName": "절임탱크 #1",
    "lotNo": "LOT-20260424-CAB-001",
    "sensorData": {
      "sensor": "TEMP-01",
      "recentReadings": [
        { "at": "2026-04-24T14:13:00.000Z", "value": 5.2 },
        { "at": "2026-04-24T14:18:00.000Z", "value": 7.5 },
        { "at": "2026-04-24T14:23:00.000Z", "value": 8.3 }
      ]
    },
    "status": "OPEN",
    "assignedTo": "usr_ope01",
    "actionHistory": [],
    "relatedAnomalies": [398, 399]
  }
}
```

---

### POST /api/v1/anomaly

**AI 이상감지 등록 (AI Service → Backend 내부 호출)**

**권한**: ADMIN (AI Service는 내부 토큰 사용)

→ [14.4 상세 설계 참조](#144-post-anomaly-ai-이상감지-등록--websocket-푸시)

**Request Body:**
```json
{
  "anomalyType": "TEMP_ABNORMAL",
  "severity": "HIGH",
  "source": "AI_MODEL_V2",
  "modelVersion": "salting-temp-v2.1",
  "confidence": 0.93,
  "title": "절임탱크 #1 온도 이탈",
  "description": "지난 10분간 온도가 8.3°C로 지속 유지",
  "equipmentId": 11,
  "lotNo": "LOT-20260424-CAB-001",
  "sensorData": {
    "sensor": "TEMP-01",
    "recentReadings": [
      { "at": "2026-04-24T14:23:00.000Z", "value": 8.3 }
    ]
  },
  "detectedAt": "2026-04-24T14:23:00.000Z"
}
```

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": 401,
    "anomalyNo": "ANO-20260424-001",
    "status": "OPEN",
    "notificationSent": {
      "websocket": true,
      "targets": ["MANAGER", "OPERATOR"]
    }
  }
}
```

---

### PUT /api/v1/anomaly/:id/acknowledge

이상 확인 (읽음 처리)

**권한**: OPERATOR, MANAGER, ADMIN

**Request Body:**
```json
{
  "comment": "현장 확인 시작"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "anomalyId": 401,
    "status": "ACKNOWLEDGED",
    "acknowledgedBy": "usr_ope01",
    "acknowledgedAt": "2026-04-24T14:25:00.000Z"
  }
}
```

---

### PUT /api/v1/anomaly/:id/resolve

이상 조치 완료

**권한**: MANAGER, ADMIN

**Request Body:**
```json
{
  "resolution": "RESOLVED",
  "rootCause": "냉각기 냉매 부족",
  "correctiveAction": "냉매 충전, 정상 온도 복귀 확인",
  "preventiveAction": "주간 냉매 잔량 점검 추가",
  "resolvedAt": "2026-04-24T14:55:00.000Z",
  "attachmentFileKeys": ["anomaly/401/report.pdf"]
}
```

| resolution | 설명 |
|---|---|
| RESOLVED | 정상 조치 완료 |
| FALSE_POSITIVE | 오탐 판정 |
| ESCALATED | 상위 보고 (외부 수리 필요 등) |

**Response 200:**
```json
{
  "success": true,
  "data": {
    "anomalyId": 401,
    "status": "RESOLVED",
    "resolvedBy": "usr_mgr01",
    "resolvedAt": "2026-04-24T14:55:00.000Z",
    "resolutionDurationMin": 32
  },
  "message": "이상이 조치 완료되었습니다."
}
```

---

### GET /api/v1/anomaly/statistics

이상감지 통계

**권한**: 전체 역할

**Query Parameters:** `?period=week|month&groupBy=type|equipment|severity`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "period": "month",
    "total": 47,
    "byStatus": { "open": 2, "acknowledged": 3, "resolved": 40, "falsePositive": 2 },
    "bySeverity": { "critical": 5, "high": 12, "medium": 20, "low": 10 },
    "byType": [
      { "type": "TEMP_ABNORMAL", "count": 18, "avgResolutionMin": 28 },
      { "type": "WEIGHT_DEVIATION", "count": 12, "avgResolutionMin": 15 },
      { "type": "METAL_DETECTED", "count": 8, "avgResolutionMin": 5 }
    ],
    "byEquipment": [
      { "equipmentName": "절임탱크 #1", "count": 15 },
      { "equipmentName": "포장기 #1", "count": 12 }
    ],
    "modelPerformance": {
      "precision": 0.957,
      "falsePositiveRate": 0.043
    }
  }
}
```

---

### GET /api/v1/anomaly/open

미처리 이상 목록 (알림 센터용)

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": 401,
      "anomalyNo": "ANO-20260424-001",
      "severity": "HIGH",
      "title": "절임탱크 #1 온도 이탈",
      "detectedAt": "2026-04-24T14:23:00.000Z",
      "elapsedMin": 12
    }
  ],
  "summary": {
    "total": 2,
    "critical": 0,
    "high": 1,
    "medium": 1
  }
}
```

---

## 12. 대시보드 API

### GET /api/v1/dashboard/overview

종합 대시보드 (홈 화면)

**권한**: 전체 역할

**Response 200 (Redis 캐시 30초):**
```json
{
  "success": true,
  "data": {
    "timestamp": "2026-04-24T15:00:00.000Z",
    "production": {
      "todayPlanned": 250,
      "todayActual": 185,
      "achievementRate": 74.0,
      "unit": "box"
    },
    "equipment": {
      "total": 18,
      "running": 12,
      "utilizationRate": 66.7
    },
    "quality": {
      "todayPassRate": 98.5,
      "defectRate": 1.5
    },
    "inventory": {
      "lowStockItems": 2,
      "expiringWithin7Days": 3
    },
    "anomaly": {
      "openCount": 2,
      "criticalCount": 0
    }
  }
}
```

---

### GET /api/v1/dashboard/production-status

생산 현황 상세

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "today": {
      "plans": [
        {
          "planNo": "PLAN-20260424-001",
          "productName": "포기김치 5kg",
          "plannedQty": 50,
          "actualQty": 48,
          "progress": 96.0,
          "status": "COMPLETED"
        }
      ]
    },
    "trend7days": [
      { "date": "2026-04-18", "planned": 230, "actual": 220 },
      { "date": "2026-04-19", "planned": 240, "actual": 235 }
    ]
  }
}
```

---

### GET /api/v1/dashboard/equipment-status

설비 상태 상세

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "equipment": [
      {
        "id": 11,
        "name": "절임탱크 #1",
        "process": "SALTING",
        "status": "RUNNING",
        "currentOee": 80.8,
        "sensorReadings": {
          "temperature": 4.2,
          "salinity": 10.1
        }
      }
    ]
  }
}
```

---

### GET /api/v1/dashboard/inventory-alert

재고 경고 (저재고 + 유통기한 임박)

**권한**: 전체 역할

**Response 200:**
```json
{
  "success": true,
  "data": {
    "lowStock": [
      { "itemName": "무 (김치용)", "currentQty": 45, "minStock": 50, "severity": "WARNING" }
    ],
    "expiringWithin7Days": [
      { "lotNo": "LOT-20260418-CAB-002", "itemName": "배추", "expiryDate": "2026-04-29", "qty": 150 }
    ]
  }
}
```

---

### GET /api/v1/dashboard/quality-trend

품질 추세

**권한**: 전체 역할

**Query Parameters:** `?period=7d|30d|90d`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "period": "30d",
    "passRateTrend": [
      { "date": "2026-04-22", "passRate": 98.0, "totalInspections": 12 },
      { "date": "2026-04-23", "passRate": 98.5, "totalInspections": 14 },
      { "date": "2026-04-24", "passRate": 99.0, "totalInspections": 10 }
    ],
    "defectTypeDistribution": [
      { "type": "외관불량", "count": 8 },
      { "type": "중량불량", "count": 4 },
      { "type": "이물질혼입", "count": 2 }
    ],
    "ccpComplianceRate": {
      "CCP1": 100,
      "CCP2": 97.4,
      "CCP3": 97.8
    }
  }
}
```

---

### GET /api/v1/dashboard/kpi

핵심 KPI 지표

**권한**: 전체 역할

**Query Parameters:** `?period=today|week|month`

**Response 200:**
```json
{
  "success": true,
  "data": {
    "period": "month",
    "kpis": {
      "oee": { "value": 80.8, "target": 85, "change": 2.1, "unit": "%" },
      "onTimeDelivery": { "value": 97.5, "target": 98, "change": 0.5, "unit": "%" },
      "firstPassYield": { "value": 98.4, "target": 99, "change": -0.2, "unit": "%" },
      "inventoryTurnover": { "value": 12.3, "target": 12, "change": 0.5, "unit": "회/년" },
      "energyPerBox": { "value": 0.85, "target": 0.8, "change": -0.03, "unit": "kWh" }
    }
  }
}
```

---

## 13. WebSocket 이벤트 설계

### 13.1 연결 엔드포인트

```
ws://mes.kkotsoon.co.kr/ws         (개발)
wss://mes.kkotsoon.co.kr/ws        (운영, TLS 필수)
```

- 라이브러리: `socket.io` (Backend) / `socket.io-client` (Frontend)
- Transport: `websocket` 우선, `polling` 폴백

### 13.2 인증 (Handshake)

```javascript
// Client → Server
const socket = io('wss://mes.kkotsoon.co.kr/ws', {
  auth: { token: accessToken },
  transports: ['websocket']
});
```

Server 측 검증 로직:
```javascript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    socket.data.user = payload;
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
});
```

### 13.3 채널 구독

| 채널 | 설명 | 권한 |
|---|---|---|
| `production` | 생산 실시간 상태 | 전체 |
| `equipment` | 설비 상태 변경 | 전체 |
| `anomaly` | AI 이상감지 알림 | 전체 |
| `inventory` | 재고 변동 (저재고/실사) | 전체 |
| `dashboard` | 대시보드 집계 업데이트 | 전체 |

**구독 요청:**
```javascript
socket.emit('subscribe', { channels: ['production', 'equipment', 'anomaly'] });
```

**구독 확인:**
```javascript
socket.on('subscribed', (data) => {
  // { channels: ['production', 'equipment', 'anomaly'] }
});
```

### 13.4 이벤트 상세

#### `production:status_update`
**채널**: production
**전송 주기**: 10초 (생산 중인 계획 있을 때)

```json
{
  "type": "production:status_update",
  "timestamp": "2026-04-24T15:00:10.000Z",
  "data": {
    "planNo": "PLAN-20260424-001",
    "productName": "포기김치 5kg",
    "plannedQty": 50,
    "actualQty": 32,
    "progress": 64.0,
    "status": "IN_PROGRESS",
    "currentSpeed": 6.5,
    "unit": "box/hr"
  }
}
```

#### `production:result_created`
**채널**: production
**전송 시점**: 생산실적 등록 즉시

```json
{
  "type": "production:result_created",
  "timestamp": "2026-04-24T16:45:00.000Z",
  "data": {
    "resultNo": "RES-20260424-001",
    "productName": "포기김치 5kg",
    "actualQty": 48,
    "defectQty": 2,
    "outputLotNo": "LOT-PRD-20260424-KIM-001"
  }
}
```

---

#### `equipment:status_change`
**채널**: equipment
**전송 시점**: 설비 상태 변경 즉시

```json
{
  "type": "equipment:status_change",
  "timestamp": "2026-04-24T14:00:00.000Z",
  "data": {
    "equipmentId": 11,
    "equipmentName": "절임탱크 #1",
    "previousStatus": "RUNNING",
    "newStatus": "MAINTENANCE",
    "reason": "정기 점검"
  }
}
```

#### `equipment:sensor_update`
**채널**: equipment
**전송 주기**: 30초

```json
{
  "type": "equipment:sensor_update",
  "timestamp": "2026-04-24T15:00:30.000Z",
  "data": {
    "sensors": [
      {
        "equipmentId": 11,
        "sensorId": "TEMP-01",
        "type": "TEMPERATURE",
        "value": 4.2,
        "unit": "°C",
        "status": "NORMAL",
        "standard": { "min": 2, "max": 6 }
      }
    ]
  }
}
```

---

#### `anomaly:new`
**채널**: anomaly
**전송 시점**: 이상감지 등록 즉시

```json
{
  "type": "anomaly:new",
  "timestamp": "2026-04-24T14:23:00.000Z",
  "data": {
    "anomalyId": 401,
    "anomalyNo": "ANO-20260424-001",
    "severity": "HIGH",
    "title": "절임탱크 #1 온도 이탈",
    "description": "지난 10분간 온도가 8.3°C로 지속",
    "equipmentName": "절임탱크 #1",
    "link": "/anomaly/401",
    "targetRoles": ["MANAGER", "OPERATOR", "ADMIN"],
    "soundAlert": true
  }
}
```

#### `anomaly:resolved`
**채널**: anomaly
**전송 시점**: 조치 완료 시

```json
{
  "type": "anomaly:resolved",
  "timestamp": "2026-04-24T14:55:00.000Z",
  "data": {
    "anomalyId": 401,
    "resolvedBy": "김공장",
    "resolutionDurationMin": 32
  }
}
```

---

#### `inventory:low_stock`
**채널**: inventory
**전송 시점**: 저재고 진입 시 (1회)

```json
{
  "type": "inventory:low_stock",
  "timestamp": "2026-04-24T10:00:00.000Z",
  "data": {
    "itemId": 103,
    "itemName": "무 (김치용)",
    "currentQty": 45,
    "minStock": 50,
    "severity": "WARNING"
  }
}
```

#### `inventory:expiry_alert`
**채널**: inventory
**전송 주기**: 1일 1회 (08:00)

```json
{
  "type": "inventory:expiry_alert",
  "timestamp": "2026-04-24T08:00:00.000Z",
  "data": {
    "criticalCount": 1,
    "warningCount": 3,
    "lots": [
      { "lotNo": "LOT-20260415-CAB-001", "daysRemaining": 5, "severity": "CRITICAL" }
    ]
  }
}
```

---

#### `dashboard:refresh`
**채널**: dashboard
**전송 주기**: 30초 (집계 갱신 시)

```json
{
  "type": "dashboard:refresh",
  "timestamp": "2026-04-24T15:00:00.000Z",
  "data": {
    "achievementRate": 74.0,
    "equipmentUtilization": 66.7,
    "todayPassRate": 98.5,
    "openAnomalies": 2
  }
}
```

---

## 14. 주요 복잡 API 상세 설계

### 14.1 POST /receiving/:id/accept (입고 확정 → 재고 반영)

**목적**: 검사 통과한 입고건을 재고에 반영하고 LOT을 자동 생성

**트랜잭션 시퀀스 다이어그램**:

```
[API]         [PostgreSQL]        [Redis]         [WebSocket]
  │                │                 │                  │
  │ 1. BEGIN       │                 │                  │
  │ ──────────────>│                 │                  │
  │                │                 │                  │
  │ 2. SELECT FOR UPDATE receiving   │                  │
  │ ──────────────>│                 │                  │
  │                │                 │                  │
  │ 3. 검증         │                 │                  │
  │  - status='INSPECTING'           │                  │
  │  - inspection result='PASS'      │                  │
  │                                  │                  │
  │ 4. 채번: LOT-{YYYYMMDD}-{itemCode}-{SEQ}            │
  │    SELECT COALESCE(MAX(seq), 0)+1                   │
  │    FROM lots WHERE DATE(created_at)=...             │
  │                                  │                  │
  │ 5. INSERT INTO lots              │                  │
  │ ──────────────>│                 │                  │
  │                                  │                  │
  │ 6. INSERT INTO inventory_transactions               │
  │    (type=RECEIVING, qty=+995)    │                  │
  │ ──────────────>│                 │                  │
  │                                  │                  │
  │ 7. UPDATE inventory SET          │                  │
  │    total_qty=total_qty+995,      │                  │
  │    available_qty=available_qty+995                  │
  │ ──────────────>│                 │                  │
  │                                  │                  │
  │ 8. UPDATE receiving SET status='ACCEPTED'           │
  │ ──────────────>│                 │                  │
  │                                  │                  │
  │ 9. COMMIT      │                 │                  │
  │ ──────────────>│                 │                  │
  │                                  │                  │
  │ 10. Redis 캐시 무효화             │                  │
  │    DEL inventory:item:{id}       │                  │
  │ ────────────────────────────────>│                  │
  │                                                     │
  │ 11. WebSocket 푸시                                  │
  │    channel=inventory, type=inventory:updated        │
  │ ─────────────────────────────────────────────────>  │
  │                                                     │
  │ 12. Response 200                                    │
  │ <────                                               │
```

**의사 코드**:
```typescript
async function acceptReceiving(receivingId: number, body: AcceptDto, user: User) {
  return db.$transaction(async (tx) => {
    // 1. 입고 건 조회 + 락
    const receiving = await tx.receiving.findUnique({
      where: { id: receivingId },
      include: { inspection: true }
    });
    if (!receiving) throw new ApiError('RECEIVING_001', 404);
    if (receiving.status !== 'INSPECTING')
      throw new ApiError('RECEIVING_002', 409);
    if (receiving.inspection?.result !== 'PASS')
      throw new ApiError('RECEIVING_003', 422);

    // 2. LOT 번호 채번 (동일 날짜 동일 품목 기준 일련번호)
    const today = dayjs().format('YYYYMMDD');
    const item = await tx.item.findUnique({ where: { id: receiving.itemId } });
    const seq = await tx.lot.count({
      where: {
        itemId: receiving.itemId,
        createdAt: { gte: dayjs().startOf('day').toDate() }
      }
    });
    const lotNo = `LOT-${today}-${item.itemCode.split('-')[1]}-${String(seq + 1).padStart(3, '0')}`;

    // 3. LOT 생성
    const lot = await tx.lot.create({
      data: {
        lotNo,
        itemId: receiving.itemId,
        qty: body.acceptedQty,
        unit: receiving.unit,
        storageLocation: body.storageLocation,
        expiryDate: body.expiryDate,
        receivingId: receivingId,
        status: 'AVAILABLE',
      }
    });

    // 4. 재고 증가
    const inventory = await tx.inventory.upsert({
      where: { itemId: receiving.itemId },
      update: {
        totalQty: { increment: body.acceptedQty },
        availableQty: { increment: body.acceptedQty },
      },
      create: {
        itemId: receiving.itemId,
        totalQty: body.acceptedQty,
        availableQty: body.acceptedQty,
      }
    });

    // 5. 거래 이력 기록
    const txn = await tx.inventoryTransaction.create({
      data: {
        transactionType: 'RECEIVING',
        itemId: receiving.itemId,
        lotId: lot.id,
        qty: body.acceptedQty,
        beforeQty: inventory.totalQty - body.acceptedQty,
        afterQty: inventory.totalQty,
        refType: 'receiving',
        refId: receivingId,
        operatorId: user.id,
      }
    });

    // 6. 입고 상태 업데이트
    await tx.receiving.update({
      where: { id: receivingId },
      data: { status: 'ACCEPTED', acceptedAt: new Date() }
    });

    return { lot, txn };
  }).then(async (result) => {
    // 트랜잭션 외부: 캐시/이벤트
    await redis.del(`inventory:item:${result.lot.itemId}`);
    await redis.del(`dashboard:overview`);
    io.to('inventory').emit('inventory:updated', {
      type: 'inventory:updated',
      timestamp: new Date().toISOString(),
      data: { itemId: result.lot.itemId, lotNo: result.lot.lotNo, change: '+' + result.lot.qty }
    });
    return result;
  });
}
```

**에러 케이스**:

| 상황 | HTTP | Error Code |
|---|---|---|
| receiving not found | 404 | RECEIVING_001 |
| status가 INSPECTING이 아님 | 409 | RECEIVING_002 |
| inspection이 PASS가 아님 | 422 | RECEIVING_003 |
| acceptedQty가 actualQty 초과 | 422 | RECEIVING_004 |
| 트랜잭션 실패 (DB 오류) | 500 | SYS_005 |

---

### 14.2 POST /shipment/:id/confirm (출하 확정 → FIFO 재고 차감)

**목적**: 출하 확정 시 가장 오래된 LOT부터 FIFO 방식으로 재고 차감 + 납품추적

**FIFO 선택 쿼리**:
```sql
SELECT id, lot_no, qty, expiry_date
FROM lots
WHERE item_id = $1
  AND status = 'AVAILABLE'
  AND qty > 0
ORDER BY expiry_date ASC, created_at ASC
FOR UPDATE;
```

**처리 로직**:
```typescript
async function confirmShipment(shipmentId: number, body: ConfirmDto, user: User) {
  return db.$transaction(async (tx) => {
    const shipment = await tx.shipment.findUnique({
      where: { id: shipmentId },
      include: { items: true }
    });
    if (!shipment) throw new ApiError('SHIPMENT_001', 404);
    if (shipment.status !== 'PLANNED' && shipment.status !== 'LOADING')
      throw new ApiError('SHIPMENT_002', 409);

    const fifoResults = [];

    // 각 품목별로 FIFO 차감
    for (const item of body.actualQuantities) {
      let remaining = item.shippedQty;

      // FIFO: expiry_date ASC, created_at ASC
      const lots = await tx.lot.findMany({
        where: {
          itemId: item.itemId,
          status: 'AVAILABLE',
          qty: { gt: 0 }
        },
        orderBy: [
          { expiryDate: 'asc' },
          { createdAt: 'asc' }
        ]
      });

      const totalAvailable = lots.reduce((s, l) => s + Number(l.qty), 0);
      if (totalAvailable < remaining)
        throw new ApiError('SHIPMENT_003', 422,
          `재고 부족: 필요 ${remaining}, 가용 ${totalAvailable}`);

      const consumedLots = [];

      for (const lot of lots) {
        if (remaining <= 0) break;

        const deductQty = Math.min(Number(lot.qty), remaining);

        // LOT 차감
        await tx.lot.update({
          where: { id: lot.id },
          data: {
            qty: { decrement: deductQty },
            status: Number(lot.qty) - deductQty === 0 ? 'CONSUMED' : 'AVAILABLE'
          }
        });

        // 거래 이력
        await tx.inventoryTransaction.create({
          data: {
            transactionType: 'SHIPMENT',
            itemId: item.itemId,
            lotId: lot.id,
            qty: -deductQty,
            refType: 'shipment',
            refId: shipmentId,
            operatorId: user.id,
          }
        });

        // 출하-LOT 매핑 기록 (추적성)
        await tx.shipmentLot.create({
          data: {
            shipmentId,
            lotId: lot.id,
            qty: deductQty,
          }
        });

        consumedLots.push({
          lotNo: lot.lotNo,
          qty: deductQty,
          expiryDate: lot.expiryDate
        });

        remaining -= deductQty;
      }

      // 재고 총량 차감
      await tx.inventory.update({
        where: { itemId: item.itemId },
        data: {
          totalQty: { decrement: item.shippedQty },
          availableQty: { decrement: item.shippedQty },
        }
      });

      fifoResults.push({ itemId: item.itemId, consumedLots });
    }

    // 출하 상태 변경
    await tx.shipment.update({
      where: { id: shipmentId },
      data: {
        status: 'SHIPPED',
        shippedAt: body.shippedAt,
      }
    });

    return { fifoResults };
  }).then(async (result) => {
    await redis.del(`dashboard:overview`);
    io.to('inventory').emit('inventory:updated', {
      type: 'shipment:confirmed',
      data: { shipmentId, fifoConsumption: result.fifoResults }
    });
    return result;
  });
}
```

**동시성 처리**: 같은 LOT에 여러 출하 확정이 동시 발생하는 경우 `SELECT ... FOR UPDATE` 로 행 잠금.

**에러 케이스**:

| 상황 | HTTP | Error Code |
|---|---|---|
| 출하 건 없음 | 404 | SHIPMENT_001 |
| 이미 출하됨 | 409 | SHIPMENT_002 |
| 재고 부족 | 422 | SHIPMENT_003 |
| 납기일 경과 (경고) | 422 | SHIPMENT_004 |

---

### 14.3 GET /production/results/:id/traceability (LOT 역추적)

**목적**: 완제품 LOT 1개를 기준으로 원료 LOT, 검사, 설비, 출하 전체 이력 추적 (HACCP 회수 대응)

**핵심 데이터 관계**:
```
production_results
    ├── production_result_lots  (소비된 원료 LOT, N개)
    │        └── lots (원료)
    │               └── receiving (입고)
    │                      └── inspection (입고 검사)
    │
    ├── output_lot (생산된 LOT)
    │        └── shipment_lots (해당 LOT이 출하된 기록)
    │               └── shipment
    │
    └── inspections (공정/출하 검사)
```

**최적화된 단일 조회 쿼리** (CTE 활용):
```sql
WITH result_info AS (
  SELECT r.id, r.result_no, r.plan_id, r.output_lot_id, r.ended_at,
         l.lot_no AS output_lot_no, l.qty, l.unit,
         i.item_name AS product_name
  FROM production_results r
  JOIN lots l ON r.output_lot_id = l.id
  JOIN items i ON l.item_id = i.id
  WHERE r.id = $1
),
raw_materials AS (
  SELECT prl.consumed_qty, prl.unit,
         l.lot_no, l.expiry_date,
         i.item_name,
         rcv.receiving_no, rcv.received_date,
         p.partner_name AS supplier_name,
         insp.result AS inspection_result
  FROM production_result_lots prl
  JOIN lots l ON prl.lot_id = l.id
  JOIN items i ON l.item_id = i.id
  LEFT JOIN receiving rcv ON l.receiving_id = rcv.id
  LEFT JOIN partners p ON rcv.partner_id = p.id
  LEFT JOIN inspections insp ON insp.target_type = 'receiving'
                             AND insp.target_id = rcv.id
  WHERE prl.production_result_id = $1
),
downstream_shipments AS (
  SELECT s.shipment_no, s.shipped_at, sl.qty, sl.unit,
         p.partner_name AS customer_name
  FROM shipment_lots sl
  JOIN lots l ON sl.lot_id = l.id
  JOIN shipment s ON sl.shipment_id = s.id
  JOIN partners p ON s.customer_id = p.id
  WHERE l.id = (SELECT output_lot_id FROM result_info)
),
all_inspections AS (
  SELECT inspection_no, inspection_type AS stage, result
  FROM inspections
  WHERE (target_type = 'receiving' AND target_id IN (
          SELECT rcv.id FROM production_result_lots prl
          JOIN lots l ON prl.lot_id = l.id
          JOIN receiving rcv ON l.receiving_id = rcv.id
          WHERE prl.production_result_id = $1
        ))
     OR (target_type = 'production_result' AND target_id = $1)
     OR (target_type = 'lot' AND target_id = (
           SELECT output_lot_id FROM result_info))
)
SELECT
  json_build_object(
    'productionResult', (SELECT row_to_json(result_info) FROM result_info),
    'consumedRawMaterials', (SELECT json_agg(raw_materials) FROM raw_materials),
    'inspections', (SELECT json_agg(all_inspections) FROM all_inspections),
    'shipments', (SELECT json_agg(downstream_shipments) FROM downstream_shipments)
  ) AS trace;
```

**성능 고려사항**:
- 공통 인덱스:
  - `production_result_lots(production_result_id)`
  - `shipment_lots(lot_id)`
  - `inspections(target_type, target_id)`
- 응답 캐싱: `traceability:result:{id}` Redis 키, TTL 1시간 (완료된 LOT은 불변)

**권한**: 전체 역할 (회수 대응을 위해 VIEWER도 조회 가능)

---

### 14.4 POST /anomaly (AI 이상감지 등록 → WebSocket 푸시)

**목적**: AI Service가 감지한 이상을 Backend에 등록하고 관련 사용자에게 실시간 알림

**전체 플로우**:
```
[InfluxDB 센서]  [AI Service]         [Backend]            [Redis]         [WebSocket]
      │               │                   │                    │                │
      │ 1. 10s 주기   │                   │                    │                │
      │    센서 조회  │                   │                    │                │
      │──────────────>│                   │                    │                │
      │               │                   │                    │                │
      │               │ 2. 모델 추론       │                    │                │
      │               │   (LSTM/IF)       │                    │                │
      │               │                   │                    │                │
      │               │ 3. anomaly 감지   │                    │                │
      │               │                   │                    │                │
      │               │ 4. POST /anomaly  │                    │                │
      │               │   (X-Internal-Token) │                 │                │
      │               │──────────────────>│                    │                │
      │               │                   │                    │                │
      │               │                   │ 5. 중복 체크        │                │
      │               │                   │    (같은 equipment+type 10분 내 존재?) │
      │               │                   │ ──────────────────>│                │
      │               │                   │                    │                │
      │               │                   │ 6. INSERT anomaly  │                │
      │               │                   │                    │                │
      │               │                   │ 7. anomalyNo 채번  │                │
      │               │                   │    ANO-{YYYYMMDD}-{SEQ} │           │
      │               │                   │                    │                │
      │               │                   │ 8. WS publish      │                │
      │               │                   │ ──────────────────────────────────> │
      │               │                   │                    │                │
      │               │                   │ 9. Redis SET anomaly:open:{id}      │
      │               │                   │ ──────────────────>│                │
      │               │                   │                    │                │
      │               │ 10. 201 Created   │                    │                │
      │               │<──────────────────│                    │                │
```

**인증**: AI Service 내부 호출 전용 토큰
```
POST /api/v1/anomaly
Authorization: Bearer <AI_SERVICE_INTERNAL_TOKEN>
X-Service-Name: ai-service
```

**중복 억제 로직** (Deduplication):
```typescript
async function createAnomaly(dto: CreateAnomalyDto) {
  // 최근 10분 내 동일 equipment + type + severity 조합이 OPEN 상태로 존재하면 skip
  const dupKey = `anomaly:dedup:${dto.equipmentId}:${dto.anomalyType}`;
  const dupExists = await redis.get(dupKey);

  if (dupExists) {
    // 기존 anomaly에 sensorData 추가 (시계열 병합)
    const existingId = JSON.parse(dupExists).id;
    await db.anomaly.update({
      where: { id: existingId },
      data: {
        sensorData: {
          update: {
            recentReadings: {
              push: dto.sensorData.recentReadings
            }
          }
        }
      }
    });
    return { id: existingId, duplicate: true };
  }

  // 채번
  const today = dayjs().format('YYYYMMDD');
  const seq = await db.anomaly.count({
    where: { createdAt: { gte: dayjs().startOf('day').toDate() } }
  });
  const anomalyNo = `ANO-${today}-${String(seq + 1).padStart(3, '0')}`;

  const anomaly = await db.anomaly.create({
    data: {
      anomalyNo,
      ...dto,
      status: 'OPEN',
    }
  });

  // Dedup 캐시 (10분)
  await redis.setex(dupKey, 600, JSON.stringify({ id: anomaly.id }));

  // WebSocket 브로드캐스트
  const targetRoles = determineTargetRoles(anomaly.severity);
  io.to('anomaly').emit('anomaly:new', {
    type: 'anomaly:new',
    timestamp: new Date().toISOString(),
    data: {
      anomalyId: anomaly.id,
      anomalyNo: anomaly.anomalyNo,
      severity: anomaly.severity,
      title: anomaly.title,
      description: anomaly.description,
      equipmentName: anomaly.equipment?.equipmentName,
      link: `/anomaly/${anomaly.id}`,
      targetRoles,
      soundAlert: ['CRITICAL', 'HIGH'].includes(anomaly.severity)
    }
  });

  return anomaly;
}

function determineTargetRoles(severity: string) {
  if (severity === 'CRITICAL') return ['ADMIN', 'MANAGER', 'OPERATOR'];
  if (severity === 'HIGH') return ['MANAGER', 'OPERATOR'];
  return ['OPERATOR'];
}
```

**Rate Limit**: AI Service → Backend 호출은 `/anomaly` 기준 100회/분 제한.

---

## 15. 에러 코드 정의

### AUTH — 인증/인가

| 코드 | HTTP | 메시지 |
|---|---|---|
| AUTH_001 | 401 | 이메일 또는 비밀번호가 올바르지 않습니다. |
| AUTH_002 | 401 | Access Token이 만료되었습니다. |
| AUTH_003 | 401 | Refresh Token이 만료되었습니다. 다시 로그인해주세요. |
| AUTH_004 | 401 | 유효하지 않은 토큰입니다. |
| AUTH_005 | 403 | 해당 작업을 수행할 권한이 없습니다. |
| AUTH_006 | 403 | 계정이 비활성화되었습니다. 관리자에게 문의하세요. |
| AUTH_007 | 429 | 로그인 시도 횟수 초과. 5분 후 다시 시도하세요. |
| AUTH_008 | 401 | Refresh Token 재사용 감지. 보안상 모든 세션을 종료했습니다. |

### ITEM — 품목

| 코드 | HTTP | 메시지 |
|---|---|---|
| ITEM_001 | 404 | 품목을 찾을 수 없습니다. |
| ITEM_002 | 409 | 이미 존재하는 품목 코드입니다. |
| ITEM_003 | 409 | 진행 중인 생산계획에서 사용 중인 품목은 비활성화할 수 없습니다. |
| ITEM_004 | 422 | 품목 분류에 따른 필수 필드가 누락되었습니다. |

### PARTNER — 거래처

| 코드 | HTTP | 메시지 |
|---|---|---|
| PARTNER_001 | 404 | 거래처를 찾을 수 없습니다. |
| PARTNER_002 | 409 | 이미 존재하는 거래처 코드 또는 사업자번호입니다. |
| PARTNER_003 | 409 | 진행 중인 거래가 있는 거래처는 비활성화할 수 없습니다. |

### EQUIPMENT — 설비

| 코드 | HTTP | 메시지 |
|---|---|---|
| EQUIPMENT_001 | 404 | 설비를 찾을 수 없습니다. |
| EQUIPMENT_002 | 409 | 설비가 가동 중입니다. 중단 후 다시 시도하세요. |
| EQUIPMENT_003 | 422 | 설비 점검 주기가 초과되었습니다. |
| EQUIPMENT_004 | 422 | 유효하지 않은 상태 전이입니다. |

### RECEIVING — 입고

| 코드 | HTTP | 메시지 |
|---|---|---|
| RECEIVING_001 | 404 | 입고 건을 찾을 수 없습니다. |
| RECEIVING_002 | 409 | 이미 처리된 입고 건입니다. |
| RECEIVING_003 | 422 | 검사 합격 상태에서만 입고 확정이 가능합니다. |
| RECEIVING_004 | 422 | 확정 수량이 실입고 수량을 초과합니다. |
| RECEIVING_005 | 422 | 저장 위치가 지정되지 않았습니다. |

### INSPECTION — 검사

| 코드 | HTTP | 메시지 |
|---|---|---|
| INSPECTION_001 | 404 | 검사 건을 찾을 수 없습니다. |
| INSPECTION_002 | 409 | 이미 승인된 검사는 수정할 수 없습니다. |
| INSPECTION_003 | 422 | 검사 파라미터가 기준 스키마를 만족하지 않습니다. |
| INSPECTION_004 | 422 | CCP 항목이 누락되었습니다. |

### INVENTORY — 재고

| 코드 | HTTP | 메시지 |
|---|---|---|
| INVENTORY_001 | 422 | 재고가 부족합니다. |
| INVENTORY_002 | 404 | 재고 항목을 찾을 수 없습니다. |
| INVENTORY_003 | 404 | LOT을 찾을 수 없습니다. |
| INVENTORY_004 | 422 | 유통기한이 만료된 LOT입니다. |
| INVENTORY_005 | 409 | 조정 수량이 현재 재고량을 초과합니다. |

### PRODUCTION — 생산

| 코드 | HTTP | 메시지 |
|---|---|---|
| PRODUCTION_001 | 404 | 생산계획을 찾을 수 없습니다. |
| PRODUCTION_002 | 422 | BOM 자재 재고가 부족합니다. |
| PRODUCTION_003 | 409 | 이미 승인된 계획은 수정할 수 없습니다. |
| PRODUCTION_004 | 422 | 설비가 해당 공정에 배정될 수 없습니다. |
| PRODUCTION_005 | 409 | 진행 중인 실적이 있는 계획은 취소할 수 없습니다. |

### SHIPMENT — 출하

| 코드 | HTTP | 메시지 |
|---|---|---|
| SHIPMENT_001 | 404 | 출하 건을 찾을 수 없습니다. |
| SHIPMENT_002 | 409 | 이미 출하된 건입니다. |
| SHIPMENT_003 | 422 | 출하 수량이 가용 재고보다 많습니다. |
| SHIPMENT_004 | 422 | 출하 납기일이 지났습니다. |

### ANOMALY — AI 이상

| 코드 | HTTP | 메시지 |
|---|---|---|
| ANOMALY_001 | 404 | 이상감지 건을 찾을 수 없습니다. |
| ANOMALY_002 | 409 | 이미 조치 완료된 이상입니다. |
| ANOMALY_003 | 422 | 조치 내용이 필수 입력입니다. |

### FILE — 파일 업로드

| 코드 | HTTP | 메시지 |
|---|---|---|
| FILE_001 | 413 | 파일 크기가 10MB를 초과합니다. |
| FILE_002 | 422 | 허용되지 않는 파일 형식입니다. |
| FILE_003 | 410 | Presigned URL이 만료되었습니다. 다시 요청하세요. |

### SYSTEM — 공통

| 코드 | HTTP | 메시지 |
|---|---|---|
| SYS_001 | 400 | 요청 데이터 형식이 올바르지 않습니다. |
| SYS_002 | 404 | 요청한 리소스를 찾을 수 없습니다. |
| SYS_003 | 409 | 중복된 데이터입니다. |
| SYS_004 | 429 | 요청이 너무 많습니다. 잠시 후 다시 시도하세요. |
| SYS_005 | 500 | 서버 내부 오류가 발생했습니다. |
| SYS_006 | 503 | 서비스가 일시적으로 사용 불가합니다. |

---

## 16. API 보안 설계

### 16.1 Rate Limiting 정책

| 대상 | 제한 | 초과 시 |
|---|---|---|
| 로그인 API | IP당 5회/분 | 5분 잠금 (AUTH_007) |
| 일반 API (인증 후) | 사용자당 200회/분 | 429 반환 |
| 파일 업로드 | 사용자당 20회/분 | 429 반환 |
| AI Service → /anomaly | 서비스당 100회/분 | 429 반환 |
| WebSocket 메시지 | 연결당 60회/분 | 연결 종료 |

Rate Limit 응답 헤더:
```
X-RateLimit-Limit: 200
X-RateLimit-Remaining: 145
X-RateLimit-Reset: 1745500900
Retry-After: 30
```

**구현**: `express-rate-limit` + Redis store

### 16.2 CORS 설정

```javascript
// cors.config.js
const corsOptions = {
  origin: [
    'https://mes.kkotsoon.co.kr',
    'https://admin.kkotsoon.co.kr',
    ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000'] : [])
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  credentials: true,       // Refresh Token Cookie 전송 허용
  maxAge: 86400            // Preflight 캐시 24시간
};
```

### 16.3 입력값 검증 (Zod/Joi 스키마 예시)

```typescript
// schemas/receiving.schema.ts
import { z } from 'zod';

export const AcceptReceivingSchema = z.object({
  acceptedQty: z.number().positive().max(100000),
  rejectedQty: z.number().min(0).max(100000).optional(),
  storageLocation: z.string().min(1).max(50),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  memo: z.string().max(500).optional()
});

export const CreateItemSchema = z.object({
  itemCode: z.string().min(1).max(20).regex(/^[A-Z0-9-]+$/),
  itemName: z.string().min(1).max(100),
  itemType: z.enum(['RAW_MATERIAL', 'SUB_MATERIAL', 'FINISHED']),
  unit: z.string().min(1).max(10),
  spec: z.string().max(200).optional(),
  safetyStock: z.number().min(0).optional(),
  minStock: z.number().min(0).optional(),
  shelfLifeDays: z.number().int().positive().optional(),
  storageTemp: z.object({
    min: z.number(),
    max: z.number()
  }).refine(d => d.min < d.max, '최소 온도가 최대보다 커야 합니다.').optional()
});

export const LoginSchema = z.object({
  email: z.string().email().max(100),
  password: z.string().min(8).max(100)
});
```

### 16.4 보안 응답 헤더

```javascript
// security-headers.middleware.js
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', "default-src 'self'");
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.removeHeader('X-Powered-By');
  next();
});
```

### 16.5 감사 로그 (Audit Log)

다음 이벤트는 별도 `audit_logs` 테이블에 기록:

| 이벤트 | 필수 필드 |
|---|---|
| 로그인/로그아웃 | userId, ip, userAgent, result |
| 승인 작업 (생산/검사/재고조정) | userId, targetType, targetId, beforeState, afterState |
| 재고 조정 | userId, itemId, adjustQty, reason |
| 이상 조치 | userId, anomalyId, resolution |
| 권한 변경 | adminId, targetUserId, fromRole, toRole |
| 데이터 삭제/비활성화 | userId, entity, entityId, reason |

보존 기간: 3년 (HACCP 규정)

### 16.6 SQL Injection 방지

- Prisma/TypeORM 등 ORM 파라미터 바인딩 강제
- Raw SQL 사용 시 `$1, $2` 플레이스홀더 필수 (문자열 연결 금지)
- ESLint 규칙: `no-raw-sql` 에러 처리

### 16.7 비밀번호 정책

- 해싱: `bcrypt` with cost factor 12
- 최소 길이: 8자
- 복잡도: 영문 대/소문자 + 숫자 + 특수문자 중 3종 이상
- 90일 주기 강제 변경
- 최근 5개 비밀번호 재사용 금지

---

## 17. AI Service 내부 API

Python FastAPI (Port 8000) 에서 Backend로 제공되는 내부 API. 외부 노출 금지.

### POST /internal/ai/inspect-image

입고 검사 이미지 분석 (이물질/외관 불량 검출)

**권한**: 내부 서비스 (X-Internal-Token)

**Request Body:**
```json
{
  "imageUrl": "https://kim-mes-cdn.cloudfront.net/inspection/3301/photo1.jpg",
  "inspectionType": "RECEIVING",
  "itemType": "RAW_MATERIAL"
}
```

**Response 200:**
```json
{
  "modelVersion": "yolo-kim-v3.2",
  "confidence": 0.94,
  "predictions": [
    { "class": "foreign_object", "confidence": 0.88, "bbox": [120, 240, 180, 300] }
  ],
  "overallJudgement": "WARNING",
  "processingTimeMs": 245
}
```

### POST /internal/ai/predict-anomaly

시계열 이상 예측 (LSTM/Isolation Forest)

**Request Body:**
```json
{
  "equipmentId": 11,
  "sensorType": "TEMPERATURE",
  "recentReadings": [
    { "at": "2026-04-24T14:13:00.000Z", "value": 5.2 },
    { "at": "2026-04-24T14:18:00.000Z", "value": 7.5 }
  ],
  "standard": { "min": 2, "max": 6 }
}
```

**Response 200:**
```json
{
  "isAnomaly": true,
  "confidence": 0.93,
  "predictedType": "TEMP_ABNORMAL",
  "severity": "HIGH",
  "nextReadingForecast": 8.8,
  "recommendation": "냉각기 점검 필요"
}
```

### POST /internal/ai/predict-demand

수요 예측 (ARIMA/Prophet)

**Request Body:**
```json
{
  "productId": 205,
  "forecastDays": 7,
  "includeSeasonality": true
}
```

**Response 200:**
```json
{
  "modelVersion": "prophet-v1.1",
  "forecasts": [
    { "date": "2026-04-25", "qty": 55, "lower": 48, "upper": 62 },
    { "date": "2026-04-26", "qty": 60, "lower": 52, "upper": 68 }
  ],
  "accuracy": { "mape": 0.08, "rmse": 4.2 }
}
```

---

## 부록 A. 엔드포인트 요약 (전체 70개+)

| # | 메서드 | 경로 | 권한 | 설명 |
|---|---|---|---|---|
| 1 | POST | /auth/login | Public | 로그인 |
| 2 | POST | /auth/refresh | Cookie | 토큰 갱신 |
| 3 | POST | /auth/logout | All | 로그아웃 |
| 4 | GET | /auth/me | All | 내 정보 |
| 5 | GET | /items | All | 품목 목록 |
| 6 | GET | /items/:id | All | 품목 상세 |
| 7 | POST | /items | ADMIN,MGR | 품목 등록 |
| 8 | PUT | /items/:id | ADMIN,MGR | 품목 수정 |
| 9 | DELETE | /items/:id | ADMIN | 품목 비활성화 |
| 10 | GET | /items/:id/inventory | All | 품목별 재고 |
| 11 | GET | /items/low-stock | All | 저재고 목록 |
| 12 | GET | /partners | All | 거래처 목록 |
| 13 | GET | /partners/:id | All | 거래처 상세 |
| 14 | POST | /partners | ADMIN,MGR | 거래처 등록 |
| 15 | PUT | /partners/:id | ADMIN,MGR | 거래처 수정 |
| 16 | DELETE | /partners/:id | ADMIN | 거래처 비활성화 |
| 17 | GET | /partners/:id/receivings | All | 입고 이력 |
| 18 | GET | /partners/:id/shipments | All | 출하 이력 |
| 19 | GET | /equipment | All | 설비 목록 |
| 20 | GET | /equipment/:id | All | 설비 상세 |
| 21 | POST | /equipment | ADMIN,MGR | 설비 등록 |
| 22 | PUT | /equipment/:id | ADMIN,MGR | 설비 수정 |
| 23 | PUT | /equipment/:id/status | ALL | 상태 변경 |
| 24 | GET | /equipment/:id/anomalies | All | 이상이력 |
| 25 | GET | /equipment/:id/oee | All | OEE |
| 26 | GET | /equipment/status-summary | All | 전체 가동현황 |
| 27 | GET | /receiving | All | 입고 목록 |
| 28 | GET | /receiving/:id | All | 입고 상세 |
| 29 | POST | /receiving | ALL | 입고 등록 |
| 30 | PUT | /receiving/:id | ALL | 입고 수정 |
| 31 | PUT | /receiving/:id/status | ALL | 상태 변경 |
| 32 | POST | /receiving/:id/accept | MGR,ADMIN | 입고 확정 |
| 33 | POST | /receiving/:id/reject | MGR,ADMIN | 반품 처리 |
| 34 | GET | /inspection | All | 검사 목록 |
| 35 | GET | /inspection/:id | All | 검사 상세 |
| 36 | POST | /inspection | ALL | 검사 등록 |
| 37 | PUT | /inspection/:id | ALL | 검사 수정 |
| 38 | PUT | /inspection/:id/approve | MGR,ADMIN | 승인 |
| 39 | GET | /inspection/haccp-report | MGR+ | HACCP 보고서 |
| 40 | GET | /inspection/pass-rate | All | 합격률 |
| 41 | GET | /inventory | All | 재고 현황 |
| 42 | GET | /inventory/:item_id | All | 품목별 재고 |
| 43 | POST | /inventory/adjust | ADMIN,MGR | 재고 조정 |
| 44 | GET | /inventory/transactions | All | 거래내역 |
| 45 | GET | /inventory/expiry-alert | All | 유통기한 알림 |
| 46 | GET | /inventory/lot/:lot_no | All | LOT 추적 |
| 47 | POST | /inventory/count | ALL | 재고 실사 |
| 48 | GET | /production/plans | All | 계획 목록 |
| 49 | GET | /production/plans/daily | All | 일간 계획 |
| 50 | GET | /production/plans/weekly | All | 주간 계획 |
| 51 | POST | /production/plans | ADMIN,MGR | 계획 등록 |
| 52 | PUT | /production/plans/:id | ADMIN,MGR | 계획 수정 |
| 53 | PUT | /production/plans/:id/approve | MGR,ADMIN | 계획 승인 |
| 54 | PUT | /production/plans/:id/cancel | MGR,ADMIN | 계획 취소 |
| 55 | GET | /production/results | All | 실적 목록 |
| 56 | POST | /production/results | ALL | 실적 등록 |
| 57 | PUT | /production/results/:id | ADMIN,MGR | 실적 수정 |
| 58 | GET | /production/results/summary | All | 실적 요약 |
| 59 | GET | /production/results/achievement | All | 달성률 |
| 60 | GET | /production/results/:id/traceability | All | LOT 역추적 |
| 61 | GET | /shipment | All | 출하 목록 |
| 62 | GET | /shipment/:id | All | 출하 상세 |
| 63 | POST | /shipment | ALL | 출하 등록 |
| 64 | PUT | /shipment/:id | ADMIN,MGR | 출하 수정 |
| 65 | PUT | /shipment/:id/status | ALL | 상태 변경 |
| 66 | POST | /shipment/:id/confirm | MGR,ADMIN | 출하 확정 |
| 67 | GET | /shipment/delivery-schedule | All | 납품 일정 |
| 68 | GET | /anomaly | All | 이상 목록 |
| 69 | GET | /anomaly/:id | All | 이상 상세 |
| 70 | POST | /anomaly | Internal | 이상 등록 |
| 71 | PUT | /anomaly/:id/acknowledge | ALL | 확인 |
| 72 | PUT | /anomaly/:id/resolve | MGR,ADMIN | 조치 완료 |
| 73 | GET | /anomaly/statistics | All | 통계 |
| 74 | GET | /anomaly/open | All | 미처리 목록 |
| 75 | GET | /dashboard/overview | All | 종합 대시보드 |
| 76 | GET | /dashboard/production-status | All | 생산 현황 |
| 77 | GET | /dashboard/equipment-status | All | 설비 현황 |
| 78 | GET | /dashboard/inventory-alert | All | 재고 경고 |
| 79 | GET | /dashboard/quality-trend | All | 품질 추세 |
| 80 | GET | /dashboard/kpi | All | KPI |

**총 80개 엔드포인트** (인증 4 + 품목 7 + 거래처 7 + 설비 8 + 입고 7 + 검사 7 + 재고 7 + 생산 13 + 출하 7 + AI이상 7 + 대시보드 6)

---

## 부록 B. 변경 이력

| 버전 | 일자 | 작성자 | 변경 내용 |
|---|---|---|---|
| v1.0 | 2026-04-24 | Enterprise Expert | 초안 작성 — 11개 모듈 80개 엔드포인트 + WebSocket 이벤트 + 주요 복잡 API 상세 설계 |

---

**문서 종료**
