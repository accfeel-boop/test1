// 기존 정적 데이터를 SQLite DB로 마이그레이션하는 스크립트
// 실행: npx ts-node scripts/migrate-papers.ts

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'rebook.db');

// data 폴더 생성
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// 테이블 생성
db.exec(`
  CREATE TABLE IF NOT EXISTS papers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doi TEXT UNIQUE,
    title TEXT NOT NULL,
    authors TEXT DEFAULT '[]',
    year INTEGER,
    journal TEXT,
    abstract TEXT,
    category TEXT DEFAULT 'OTHER',
    tags TEXT DEFAULT '[]',
    ai_summary TEXT,
    key_findings TEXT DEFAULT '[]',
    methodology TEXT,
    limitations TEXT,
    citation_count INTEGER DEFAULT 0,
    seed_source TEXT DEFAULT 'manual',
    verification_status TEXT DEFAULT 'pending',
    rebook_claim TEXT,
    rebook_connection TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`);

// 기존 논문 데이터
const papers = [
  {
    doi: '10.1016/j.edurev.2018.09.003',
    title: "Don't throw away your printed books: A meta-analysis on the effects of reading media on reading comprehension",
    authors: ['Delgado, P.', 'Vargas, C.', 'Ackerman, R.', 'Salmerón, L.'],
    year: 2018,
    journal: 'Educational Research Review',
    category: 'META_ANALYSIS',
    tags: ['reading comprehension', 'digital reading', 'print reading', 'meta-analysis', 'screen inferiority'],
    abstract: `본 메타분석은 종이와 디지털 텍스트 읽기 시 이해도 차이를 조사한 연구들을 체계적으로 분석했다. 2000년부터 2017년까지 발표된 54개 연구(총 171,055명 참여자)를 포함했으며, 무작위 효과 모델을 사용하여 효과 크기를 산출했다.`,
    ai_summary: '54개 연구(17만명 참여자)를 분석한 결과, 종이 읽기가 디지털 읽기보다 이해도가 유의미하게 높았다(효과크기 g=0.21). 특히 시간 제한이 있거나 정보 텍스트를 읽을 때 차이가 더 컸다.',
    key_findings: [
      '종이 읽기가 스크린 읽기보다 이해도 유의미하게 높음 (효과크기 g = 0.21)',
      '시간 제한 조건에서 종이의 이점이 더 크게 나타남',
      '정보 텍스트에서 내러티브보다 차이가 더 뚜렷함',
      '디지털 네이티브 세대(2000년 이후 출생)에서도 스크린 열등 효과 관찰',
    ],
    methodology: '체계적 메타분석. 2000-2017년 발표된 54개 연구(171,055명) 포함.',
    limitations: '연구 간 이질성 존재(I² = 68%). 출판 편향 가능성.',
    citation_count: 847,
    seed_source: 'rebook',
    verification_status: 'verified',
    rebook_claim: '1',
    rebook_connection: '디지털 읽기 시 "얕은 처리" 경향이 깊은 읽기를 방해한다는 주장의 핵심 근거',
  },
  {
    doi: '10.1016/j.ijer.2012.12.002',
    title: 'Reading linear texts on paper versus computer screen: Effects on reading comprehension',
    authors: ['Mangen, A.', 'Walgermo, B. R.', 'Brønnick, K. K.'],
    year: 2013,
    journal: 'International Journal of Educational Research',
    category: 'EXPERIMENTAL',
    tags: ['reading comprehension', 'paper', 'screen', 'linear text', 'spatial cognition'],
    abstract: '본 연구는 노르웨이 10학년 학생 72명을 대상으로 종이와 컴퓨터 스크린에서 선형 텍스트를 읽을 때 이해도 차이를 조사했다.',
    ai_summary: '72명의 학생 대상 실험에서 종이로 읽은 그룹이 스크린 그룹보다 이해도가 유의미하게 높았다.',
    key_findings: [
      '종이 읽기 그룹이 스크린 그룹보다 이해도 유의미하게 높음 (p = .02)',
      '시간적 순서/플롯 재구성 문항에서 차이가 특히 두드러짐',
      '종이책의 물리적 특성이 "공간적 인지" 단서 제공',
    ],
    methodology: '무작위 배정 실험 연구. 노르웨이 10학년 72명.',
    limitations: '단일 국가, 단일 연령대 샘플. 비교적 작은 표본 크기.',
    citation_count: 523,
    seed_source: 'rebook',
    verification_status: 'verified',
    rebook_claim: '1',
    rebook_connection: '종이책의 물리적 특성이 제공하는 공간적 단서가 깊은 읽기에 기여한다는 실험적 근거',
  },
  {
    doi: '10.3102/0034654317722961',
    title: 'Reading on paper and digitally: What the past decades of empirical research reveal',
    authors: ['Singer, L. M.', 'Alexander, P. A.'],
    year: 2017,
    journal: 'Review of Educational Research',
    category: 'LITERATURE_REVIEW',
    tags: ['reading', 'digital', 'paper', 'review', 'empirical research'],
    abstract: '본 논문은 1992년부터 2017년까지 25년간 종이와 디지털 매체에서의 읽기를 비교한 실증 연구들을 체계적으로 리뷰했다.',
    ai_summary: '25년간(1992-2017) 36개 연구를 종합한 결과, 종이 읽기가 깊이 있는 이해에 유리하다.',
    key_findings: [
      '깊이 있는 이해(추론, 비판적 분석)에서 종이 읽기가 우수',
      '"선호-수행 불일치": 학생들은 스크린 선호하나 종이에서 수행이 더 좋음',
    ],
    methodology: '체계적 문헌 리뷰. 1992-2017년 발표된 36개 실증 연구 분석.',
    limitations: '빠르게 변화하는 기술 환경으로 인해 오래된 연구의 적용 가능성 제한.',
    citation_count: 412,
    seed_source: 'rebook',
    verification_status: 'verified',
    rebook_claim: '1',
    rebook_connection: '25년간 연구 종합으로 종이 읽기가 깊이 있는 이해에 유리함을 입증',
  },
  {
    doi: '10.1073/pnas.0903620106',
    title: 'Cognitive control in media multitaskers',
    authors: ['Ophir, E.', 'Nass, C.', 'Wagner, A. D.'],
    year: 2009,
    journal: 'Proceedings of the National Academy of Sciences',
    category: 'COGNITIVE_SCIENCE',
    tags: ['multitasking', 'cognitive control', 'attention', 'media', 'working memory'],
    abstract: '본 연구는 미디어 멀티태스킹 습관이 인지 통제 능력에 미치는 영향을 조사했다.',
    ai_summary: '미디어 멀티태스킹을 많이 하는 사람들이 인지 통제의 세 가지 핵심 요소 모두에서 수행이 저조했다.',
    key_findings: [
      '고빈도 미디어 멀티태스커(HMM)가 저빈도(LMM)보다 주의 필터링 능력 저하',
      '작업 기억에서 불필요한 정보 배제 능력 저하',
      '과제 전환 시 더 큰 인지적 비용 발생',
    ],
    methodology: '실험 연구. 대학생을 HMM/LMM 그룹으로 분류.',
    limitations: '상관관계 연구로 인과관계 불명확.',
    citation_count: 2847,
    seed_source: 'rebook',
    verification_status: 'verified',
    rebook_claim: '2',
    rebook_connection: '미디어 멀티태스킹이 주의력과 인지 통제를 저하시킨다는 핵심 근거',
  },
  {
    doi: 'PMID:30923470',
    title: 'The Role of Attention in Learning in the Digital Age',
    authors: ['Lodge, J. M.', 'Harrison, W. J.'],
    year: 2019,
    journal: 'Yale Journal of Biology and Medicine',
    category: 'LITERATURE_REVIEW',
    tags: ['attention', 'learning', 'digital age', 'education', 'cognitive load'],
    abstract: '본 논문은 디지털 시대에 주의력이 학습에 미치는 영향을 종합적으로 검토했다.',
    ai_summary: '디지털 환경에서 주의력 분산이 학습에 미치는 부정적 영향과 해결책을 제시했다.',
    key_findings: [
      '학생들은 수업 시간의 20-40%를 마음 방황 상태로 보냄',
      '디지털 기기의 존재만으로도 학습 성과 저하',
      '주의 친화적 설계와 메타인지 훈련이 해결책',
    ],
    methodology: '종합 문헌 리뷰. 인지과학, 교육심리학, 신경과학 분야의 연구 종합.',
    limitations: '급변하는 디지털 환경으로 인해 연구 결과의 적용 가능성 제한.',
    citation_count: 156,
    seed_source: 'rebook',
    verification_status: 'verified',
    rebook_claim: '2',
    rebook_connection: '디지털 환경에서 주의력 분산이 학습에 미치는 영향과 해결책 제시',
  },
];

// 마이그레이션 실행
const stmt = db.prepare(`
  INSERT OR IGNORE INTO papers (doi, title, authors, year, journal, abstract, category, tags, 
    ai_summary, key_findings, methodology, limitations, citation_count, 
    seed_source, verification_status, rebook_claim, rebook_connection)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

let inserted = 0;
for (const paper of papers) {
  const result = stmt.run(
    paper.doi,
    paper.title,
    JSON.stringify(paper.authors),
    paper.year,
    paper.journal,
    paper.abstract,
    paper.category,
    JSON.stringify(paper.tags),
    paper.ai_summary,
    JSON.stringify(paper.key_findings),
    paper.methodology,
    paper.limitations,
    paper.citation_count,
    paper.seed_source,
    paper.verification_status,
    paper.rebook_claim,
    paper.rebook_connection
  );
  if (result.changes > 0) inserted++;
}

console.log(`✅ 마이그레이션 완료: ${inserted}개 논문 추가됨`);
console.log(`📁 DB 위치: ${dbPath}`);

// 확인
const count = db.prepare('SELECT COUNT(*) as count FROM papers').get() as { count: number };
console.log(`📊 총 논문 수: ${count.count}개`);

db.close();
